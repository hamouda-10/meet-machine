import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronDown } from 'lucide-react';
import {
  ASSETS,
  MITTEN_DESIGNS,
  PARTS_BOXES,
  SIZE_OPTIONS,
  TRIO_PAIR_PRICE_EGP,
  formatEgp,
  getLidSpriteStyle,
  getSpriteMetrics,
  getSpriteStyle,
  type MittenDesign,
  type SizeOption,
} from '../data/catalog';

const KNOB_CURVE = [0, 0.22, 0.48, 0.71, 0.86, 0.91, 0.93, 0.97, 0.98, 0.99, 1];
const RAIL_CURVE = [0, 0.185, 0.41, 0.61, 0.76, 0.85, 0.91, 0.945, 0.965, 0.98, 0.99, 0.997, 1];
const COMPARTMENT_CENTERS: readonly [number, number][] = [
  [508, 694],
  [695, 694],
  [880, 694],
];
const SLOT_X = [367, 537, 707, 877, 1047] as const;

function sampleCurve(table: number[], t: number): number {
  if (t <= 0) return table[0];
  if (t >= 1) return table[table.length - 1];
  const maxIdx = table.length - 1;
  const scaled = t * maxIdx;
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  return table[idx] + (table[idx + 1] - table[idx]) * frac;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface TrayBundle {
  uid: string;
  design: MittenDesign;
  slotIndex: number; // compartment 0..2
  sourceLeverCol: number; // 0..4
  landed: boolean;
  removing: boolean;
}

export interface VendingMachineHandle {
  resetMachine: (instant?: boolean) => void;
}

interface VendingMachineHeroProps {
  selectedSize: SizeOption;
  onChangeSize: (size: SizeOption) => void;
  onOrderTrio: (designs: MittenDesign[], size: SizeOption) => void;
}

export const VendingMachineHero = forwardRef<VendingMachineHandle, VendingMachineHeroProps>(
  function VendingMachineHero({ selectedSize, onChangeSize, onOrderTrio }, ref) {
    const stageRef = useRef<HTMLDivElement | null>(null);
    const phoneCardRef = useRef<HTMLDivElement | null>(null);
    const preloadedImagesRef = useRef<HTMLImageElement[]>([]);

    // Direct DOM refs for 60fps imperative animations
    const knobGroupRef = useRef<HTMLDivElement | null>(null);
    const railContainerRef = useRef<HTMLDivElement | null>(null);
    const blurFilterRef = useRef<SVGFEGaussianBlurElement | null>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    const hangSpriteRefs = useRef<(HTMLDivElement | null)[]>([]);
    const leverSpriteRefs = useRef<(HTMLDivElement | null)[]>([]);
    const bundleRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
    const lidRef = useRef<HTMLDivElement | null>(null);
    const orderPillRef = useRef<HTMLButtonElement | null>(null);

    // Responsive rig geometry state
    const [layout, setLayout] = useState({
      k: 0.9,
      x: 0,
      y: 0,
      isPortraitPhone: false,
      cardTop: 16,
    });

    // Machine interaction state
    const [bundles, setBundles] = useState<TrayBundle[]>([]);
    const [landedCount, setLandedCount] = useState(0);
    const [isPacked, setIsPacked] = useState(false);
    const [isPacking, setIsPacking] = useState(false);
    const [orderReady, setOrderReady] = useState(false);
    const [bundlesHiddenUnderLid, setBundlesHiddenUnderLid] = useState(false);
    const [isPulling, setIsPulling] = useState(false);
    const [isRemoving, setIsRemoving] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    // Mutable animation refs
    const railTargetRef = useRef(0);
    const railPosRef = useRef(0);
    const knobAngleRef = useRef(59);
    const railMovingRef = useRef(false);
    const animFrameRef = useRef<number | null>(null);
    const animStateRef = useRef<{
      startTime: number;
      knobStart: number;
      knobEnd: number;
      railStart: number;
      railEnd: number;
      lastTime: number;
      lastRailPos: number;
    } | null>(null);

    const reservedCountRef = useRef(0);
    const pullsInFlightRef = useRef(0);
    const timersRef = useRef<number[]>([]);
    const bundlesStateRef = useRef<TrayBundle[]>([]);
    bundlesStateRef.current = bundles;

    const addTimer = useCallback((fn: () => void, ms: number) => {
      if (prefersReducedMotion() || ms <= 0) {
        fn();
        return;
      }
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    }, []);

    const clearAllTimers = useCallback(() => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    }, []);

    // Preload all 4 high-res sprite/plate assets immediately on mount
    useEffect(() => {
      const urls = [ASSETS.plate, ASSETS.hang, ASSETS.roll, ASSETS.parts];
      preloadedImagesRef.current = urls.map((url) => {
        const img = new Image();
        img.src = url;
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
        return img;
      });
    }, []);

    // Position all 8 rail items imperatively from railPos
    const renderRailPositions = useCallback((pos: number) => {
      MITTEN_DESIGNS.forEach((_, i) => {
        const el = itemRefs.current[i];
        if (!el) return;
        let p = (((i - pos) % 8) + 8) % 8;
        if (p > 6.5) p -= 8;
        const x = 77 + 170 * p - 79;
        el.style.transform = `translateX(${x}px)`;
      });
    }, []);

    useEffect(() => {
      renderRailPositions(0);
      if (knobGroupRef.current) {
        knobGroupRef.current.style.transform = 'rotate(59deg)';
      }
    }, [renderRailPositions]);

    // Compute exact plate-pixel rig scaling on mount & resize
    const recomputeLayout = useCallback(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight - 56;
      const isPortraitPhone = window.innerWidth <= 640 && window.innerHeight > window.innerWidth;

      if (isPortraitPhone) {
        const ch = phoneCardRef.current?.offsetHeight ?? 138;
        const gap = 22;
        const k = Math.min((w - 16) / 962, Math.max(0.24, (h - ch - gap - 36) / 875));
        const total = ch + gap + 875 * k;
        const y0 = Math.max(12, (h - total) / 2);
        const x = w / 2 - 701 * k;
        const y = y0 + ch + gap - 15 * k;
        setLayout({ k, x, y, isPortraitPhone: true, cardTop: y0 });
      } else {
        const k = Math.min((h * 0.90) / 875, (w * 0.90) / 962);
        const x = w / 2 - 701 * k;
        const y = h / 2 - 452 * k;
        setLayout({ k, x, y, isPortraitPhone: false, cardTop: 16 });
      }
    }, []);

    useEffect(() => {
      recomputeLayout();
      const onResize = () => recomputeLayout();
      window.addEventListener('resize', onResize);
      const ro = new ResizeObserver(() => recomputeLayout());
      if (stageRef.current) ro.observe(stageRef.current);
      if (phoneCardRef.current) ro.observe(phoneCardRef.current);
      return () => {
        window.removeEventListener('resize', onResize);
        ro.disconnect();
      };
    }, [recomputeLayout]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        clearAllTimers();
        if (animFrameRef.current !== null) {
          cancelAnimationFrame(animFrameRef.current);
        }
      };
    }, [clearAllTimers]);

    // Knob Turn: +90 deg clockwise (417ms) + Rail slide (500ms after 42ms) + Motion blur
    const handleTurnKnob = useCallback(() => {
      if (pullsInFlightRef.current > 0 || isResetting) return;

      const nextTarget = railTargetRef.current + 1;
      railTargetRef.current = nextTarget;
      const targetAngle = 59 + nextTarget * 90;

      if (prefersReducedMotion()) {
        knobAngleRef.current = targetAngle;
        railPosRef.current = nextTarget;
        if (knobGroupRef.current) {
          knobGroupRef.current.style.transform = `rotate(${targetAngle}deg)`;
        }
        renderRailPositions(nextTarget);
        return;
      }

      const now = performance.now();
      animStateRef.current = {
        startTime: now,
        knobStart: knobAngleRef.current,
        knobEnd: targetAngle,
        railStart: railPosRef.current,
        railEnd: nextTarget,
        lastTime: now,
        lastRailPos: railPosRef.current,
      };
      railMovingRef.current = true;

      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }

      const tick = (t: number) => {
        const st = animStateRef.current;
        if (!st) return;

        const elapsed = t - st.startTime;
        const dt = Math.max(1, t - st.lastTime);

        // Knob progress (0..417ms)
        const knobT = Math.min(1, elapsed / 417);
        const knobK = sampleCurve(KNOB_CURVE, knobT);
        const curAngle = st.knobStart + (st.knobEnd - st.knobStart) * knobK;
        knobAngleRef.current = curAngle;
        if (knobGroupRef.current) {
          knobGroupRef.current.style.transform = `rotate(${curAngle}deg)`;
        }

        // Rail progress (42..542ms)
        const railElapsed = Math.max(0, elapsed - 42);
        const railT = Math.min(1, railElapsed / 500);
        const railK = sampleCurve(RAIL_CURVE, railT);
        const curPos = st.railStart + (st.railEnd - st.railStart) * railK;
        railPosRef.current = curPos;
        renderRailPositions(curPos);

        // Horizontal motion blur while rail moves fast
        const deltaPos = curPos - st.lastRailPos;
        const velocity = ((deltaPos * 170) / dt) * (16.7 / 4);
        const absVel = Math.abs(velocity);
        if (railContainerRef.current && blurFilterRef.current) {
          if (absVel > 0.4) {
            const stdX = Math.min(6, absVel * 0.9);
            blurFilterRef.current.setAttribute('stdDeviation', `${stdX.toFixed(2)} 0`);
            railContainerRef.current.style.filter = 'url(#rail-motion-blur)';
          } else {
            railContainerRef.current.style.filter = 'none';
          }
        }

        st.lastTime = t;
        st.lastRailPos = curPos;

        if (knobT < 1 || railT < 1) {
          animFrameRef.current = requestAnimationFrame(tick);
        } else {
          railMovingRef.current = false;
          animFrameRef.current = null;
          if (railContainerRef.current) {
            railContainerRef.current.style.filter = 'none';
          }
        }
      };

      animFrameRef.current = requestAnimationFrame(tick);
    }, [isResetting, renderRailPositions]);

    // Calculate rest translate(x, y) for a bundle in a given compartment
    const getBundleRestPos = useCallback((design: MittenDesign, slotIdx: number) => {
      const [cx, cy] = COMPARTMENT_CENTERS[slotIdx];
      const { height: h } = getSpriteMetrics(design.rollBox, 132);
      return { x: cx - 66, y: cy - h / 2 + 16, h };
    }, []);

    // Lever Pull (exact 0 -> 250 -> 335 -> 520 -> 760 -> 770 -> 920 -> 1370 ms timeline)
    const handlePullLever = useCallback(
      (colIndex: number) => {
        if (
          railMovingRef.current ||
          isPacked ||
          isPacking ||
          isRemoving ||
          isResetting ||
          reservedCountRef.current >= 3
        ) {
          return;
        }

        // Find the design currently aligned with colIndex
        const pos = Math.round(railPosRef.current);
        const designIdx = (((pos + colIndex) % 8) + 8) % 8;
        const design = MITTEN_DESIGNS[designIdx];

        // Find first free compartment (0..2)
        const usedSlots = new Set(bundlesStateRef.current.map((b) => b.slotIndex));
        let freeSlot = 0;
        for (let s = 0; s < 3; s++) {
          if (!usedSlots.has(s)) {
            freeSlot = s;
            break;
          }
        }

        reservedCountRef.current += 1;
        pullsInFlightRef.current += 1;
        setIsPulling(true);

        const reduced = prefersReducedMotion();
        const uid = `b-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        // 0-250ms: Lever swing clockwise around bottom chrome ball
        const leverEl = leverSpriteRefs.current[colIndex];
        if (leverEl && !reduced) {
          leverEl.animate(
            [
              { transform: 'rotate(0deg)', offset: 0, easing: 'ease-in-out' },
              { transform: 'rotate(8deg)', offset: 0.167, easing: 'ease-in-out' },
              { transform: 'rotate(42deg)', offset: 0.333, easing: 'ease-in-out' },
              { transform: 'rotate(45deg)', offset: 0.5, easing: 'ease-in-out' },
              { transform: 'rotate(50deg)', offset: 0.667, easing: 'ease-in-out' },
              { transform: 'rotate(3deg)', offset: 0.833, easing: 'ease-in-out' },
              { transform: 'rotate(0deg)', offset: 1 },
            ],
            { duration: 250, easing: 'linear' }
          );
        }

        // 250-335ms: Hanging sprite drops out of window
        const hangEl = hangSpriteRefs.current[designIdx];
        addTimer(() => {
          if (hangEl && !reduced) {
            hangEl.animate(
              [
                { transform: 'translateY(0px)', opacity: 1 },
                { transform: 'translateY(70px)', opacity: 0 },
              ],
              { duration: 85, easing: 'cubic-bezier(0.5, 0, 1, 1)', fill: 'forwards' }
            );
          }
        }, 250);

        // 520ms: Folded bundle spawns at chute under lever and tumbles into compartment (520-760ms)
        addTimer(() => {
          const newBundle: TrayBundle = {
            uid,
            design,
            slotIndex: freeSlot,
            sourceLeverCol: colIndex,
            landed: reduced,
            removing: false,
          };

          setBundles((prev) => [...prev, newBundle]);

          if (reduced) {
            setLandedCount((c) => Math.min(3, c + 1));
          } else {
            requestAnimationFrame(() => {
              const btnEl = bundleRefs.current.get(uid);
              if (!btnEl) return;
              const rest = getBundleRestPos(design, freeSlot);
              const startX = SLOT_X[colIndex] - 66;
              const startY = 540 - rest.h / 2;

              const anim = btnEl.animate(
                [
                  {
                    transform: `translate(${startX}px, ${startY}px) rotate(-28deg) scale(0.92)`,
                    opacity: 0,
                    offset: 0,
                  },
                  {
                    transform: `translate(${startX}px, ${startY + 6}px) rotate(-26deg) scale(0.94)`,
                    opacity: 1,
                    offset: 0.12,
                    easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)',
                  },
                  {
                    transform: `translate(${rest.x}px, ${rest.y}px) rotate(0deg) scale(1)`,
                    opacity: 1,
                    offset: 0.67,
                    easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
                  },
                  {
                    transform: `translate(${rest.x}px, ${rest.y - 9}px) rotate(2deg) scale(1)`,
                    opacity: 1,
                    offset: 0.84,
                  },
                  {
                    transform: `translate(${rest.x}px, ${rest.y}px) rotate(0deg) scale(1)`,
                    opacity: 1,
                    offset: 1,
                  },
                ],
                {
                  duration: 240,
                  easing: 'cubic-bezier(0.55, 0, 1, 0.6)',
                  fill: 'forwards',
                }
              );

              anim.onfinish = () => {
                btnEl.style.transform = `translate(${rest.x}px, ${rest.y}px)`;
                btnEl.style.opacity = '1';
                anim.cancel();
              };
            });
          }
        }, 520);

        // ~760ms: Bundle landed -> update counter & price
        if (!reduced) {
          addTimer(() => {
            setBundles((prev) =>
              prev.map((b) => (b.uid === uid ? { ...b, landed: true } : b))
            );
            setLandedCount((c) => Math.min(3, c + 1));
          }, 760);
        }

        // 770-1370ms: Same design drops back onto its hook and pendulum-swings to rest
        addTimer(() => {
          if (hangEl && !reduced) {
            const refillAnim = hangEl.animate(
              [
                { transform: 'translateY(-250px) rotate(0deg)', opacity: 1, offset: 0 },
                {
                  transform: 'translateY(0px) rotate(14deg)',
                  opacity: 1,
                  offset: 0.25,
                  easing: 'cubic-bezier(0.3, 0, 0.5, 1)',
                },
                { transform: 'translateY(0px) rotate(-8deg)', opacity: 1, offset: 0.45 },
                { transform: 'translateY(0px) rotate(4deg)', opacity: 1, offset: 0.63 },
                { transform: 'translateY(0px) rotate(-1.6deg)', opacity: 1, offset: 0.8 },
                { transform: 'translateY(0px) rotate(0deg)', opacity: 1, offset: 1 },
              ],
              {
                duration: 600,
                easing: 'cubic-bezier(0.55, 0, 1, 1)',
                fill: 'forwards',
              }
            );
            refillAnim.onfinish = () => {
              hangEl.style.transform = '';
              hangEl.style.opacity = '1';
              hangEl.getAnimations().forEach((a) => a.cancel());
            };
          } else if (hangEl) {
            hangEl.style.transform = '';
            hangEl.style.opacity = '1';
          }
        }, 770);

        // 920ms: Lever free again and bundles become live
        addTimer(() => {
          pullsInFlightRef.current = Math.max(0, pullsInFlightRef.current - 1);
          if (pullsInFlightRef.current === 0) {
            setIsPulling(false);
          }
        }, 920);
      },
      [addTimer, getBundleRestPos, isPacked, isPacking, isRemoving, isResetting]
    );

    // Remove a single bundle from the tray + slide right items left
    const handleRemoveBundle = useCallback(
      (uid: string) => {
        if (isPacked || isPacking || isPulling || isRemoving || isResetting) return;
        const target = bundlesStateRef.current.find((b) => b.uid === uid);
        if (!target) return;

        setIsRemoving(true);
        reservedCountRef.current = Math.max(0, reservedCountRef.current - 1);
        setLandedCount((c) => Math.max(0, c - 1));

        const reduced = prefersReducedMotion();
        const removedSlot = target.slotIndex;
        const btnEl = bundleRefs.current.get(uid);

        if (reduced) {
          setBundles((prev) =>
            prev
              .filter((b) => b.uid !== uid)
              .map((b) =>
                b.slotIndex > removedSlot ? { ...b, slotIndex: b.slotIndex - 1 } : b
              )
          );
          setIsRemoving(false);
          return;
        }

        // Lift & fade removed bundle (220ms)
        const rest = getBundleRestPos(target.design, removedSlot);
        if (btnEl) {
          btnEl.animate(
            [
              {
                transform: `translate(${rest.x}px, ${rest.y}px) scale(1)`,
                opacity: 1,
              },
              {
                transform: `translate(${rest.x}px, ${rest.y - 34}px) scale(0.86)`,
                opacity: 0,
              },
            ],
            {
              duration: 220,
              easing: 'cubic-bezier(0.3, 0, 0.7, 1)',
              fill: 'forwards',
            }
          );
        }

        // Slide items to its right left into freed compartment (300ms, 90ms delay)
        const toSlide = bundlesStateRef.current.filter((b) => b.slotIndex > removedSlot);
        toSlide.forEach((b) => {
          const el = bundleRefs.current.get(b.uid);
          if (!el) return;
          const from = getBundleRestPos(b.design, b.slotIndex);
          const to = getBundleRestPos(b.design, b.slotIndex - 1);
          const slideAnim = el.animate(
            [
              { transform: `translate(${from.x}px, ${from.y}px)` },
              { transform: `translate(${to.x}px, ${to.y}px)` },
            ],
            {
              duration: 300,
              delay: 90,
              easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
              fill: 'forwards',
            }
          );
          slideAnim.onfinish = () => {
            el.style.transform = `translate(${to.x}px, ${to.y}px)`;
            slideAnim.cancel();
          };
        });

        addTimer(() => {
          setBundles((prev) =>
            prev
              .filter((b) => b.uid !== uid)
              .map((b) =>
                b.slotIndex > removedSlot ? { ...b, slotIndex: b.slotIndex - 1 } : b
              )
          );
        }, 225);

        addTimer(() => {
          setIsRemoving(false);
        }, 400);
      },
      [addTimer, getBundleRestPos, isPacked, isPacking, isPulling, isRemoving, isResetting]
    );

    // Pack My Trio (170ms lid pop-on -> hide bundles -> 750ms later Order Now + pill fade up 90ms)
    const handlePackOrOrder = useCallback(() => {
      if (orderReady) {
        const sortedDesigns = [...bundlesStateRef.current]
          .sort((a, b) => a.slotIndex - b.slotIndex)
          .map((b) => b.design);
        onOrderTrio(sortedDesigns, selectedSize);
        return;
      }

      if (landedCount !== 3 || isPacking || isPacked || isPulling || isRemoving || isResetting) {
        return;
      }

      setIsPacking(true);
      const reduced = prefersReducedMotion();
      const lidEl = lidRef.current;

      if (reduced) {
        if (lidEl) {
          lidEl.style.opacity = '1';
          lidEl.style.transform = 'translateY(0px) scale(1)';
        }
        setBundlesHiddenUnderLid(true);
        setIsPacked(true);
        setIsPacking(false);
        setOrderReady(true);
        if (orderPillRef.current) {
          orderPillRef.current.style.opacity = '1';
          orderPillRef.current.style.transform = 'translateX(-50%) translateY(0px)';
        }
        return;
      }

      if (lidEl) {
        const lidAnim = lidEl.animate(
          [
            { opacity: 0, transform: 'translateY(0px) scale(0.97)', offset: 0 },
            { opacity: 0.6, transform: 'translateY(-2px) scale(0.99)', offset: 0.28 },
            { opacity: 1, transform: 'translateY(-9px) scale(1.045)', offset: 0.55 },
            { opacity: 1, transform: 'translateY(0px) scale(1)', offset: 1 },
          ],
          { duration: 170, easing: 'ease-out', fill: 'forwards' }
        );
        lidAnim.onfinish = () => {
          lidEl.style.opacity = '1';
          lidEl.style.transform = 'translateY(0px) scale(1)';
          lidAnim.cancel();
        };
      }

      addTimer(() => {
        setBundlesHiddenUnderLid(true);
        setIsPacked(true);
      }, 175);

      // 750ms later: Order Now enabled + pill fades up from 8px below (90ms ease-out)
      addTimer(() => {
        setIsPacking(false);
        setOrderReady(true);
        const pill = orderPillRef.current;
        if (pill) {
          const pillAnim = pill.animate(
            [
              { opacity: 0, transform: 'translateX(-50%) translateY(8px)' },
              { opacity: 1, transform: 'translateX(-50%) translateY(0px)' },
            ],
            { duration: 90, easing: 'ease-out', fill: 'forwards' }
          );
          pillAnim.onfinish = () => {
            pill.style.opacity = '1';
            pill.style.transform = 'translateX(-50%) translateY(0px)';
            pillAnim.cancel();
          };
        }
      }, 170 + 750);
    }, [
      addTimer,
      isPacked,
      isPacking,
      isPulling,
      isRemoving,
      isResetting,
      landedCount,
      onOrderTrio,
      orderReady,
      selectedSize,
    ]);

    // Reset machine (supports animated user reset & instant post-order reset)
    const handleReset = useCallback(
      (instant = false) => {
        if (
          !instant &&
          (isResetting || isPulling || isPacking || (bundlesStateRef.current.length === 0 && !isPacked))
        ) {
          return;
        }

        const reduced = instant || prefersReducedMotion();
        if (reduced) {
          clearAllTimers();
          if (lidRef.current) {
            lidRef.current.style.opacity = '0';
            lidRef.current.style.transform = '';
          }
          if (orderPillRef.current) {
            orderPillRef.current.style.opacity = '0';
            orderPillRef.current.style.transform = 'translateX(-50%)';
          }
          reservedCountRef.current = 0;
          pullsInFlightRef.current = 0;
          setBundles([]);
          setLandedCount(0);
          setIsPacked(false);
          setIsPacking(false);
          setOrderReady(false);
          setBundlesHiddenUnderLid(false);
          setIsPulling(false);
          setIsRemoving(false);
          setIsResetting(false);
          return;
        }

        setIsResetting(true);
        let bundleStartDelay = 0;

        if (isPacked || orderReady) {
          setOrderReady(false);
          const pill = orderPillRef.current;
          if (pill) {
            const pAnim = pill.animate(
              [
                { opacity: 1, transform: 'translateX(-50%) translateY(0px)' },
                { opacity: 0, transform: 'translateX(-50%) translateY(6px)' },
              ],
              { duration: 100, easing: 'ease-in', fill: 'forwards' }
            );
            pAnim.onfinish = () => {
              pill.style.opacity = '0';
              pAnim.cancel();
            };
          }

          const lid = lidRef.current;
          if (lid) {
            const lAnim = lid.animate(
              [
                { opacity: 1, transform: 'translateY(0px) scale(1)' },
                { opacity: 0, transform: 'translateY(-14px) scale(0.98)' },
              ],
              { duration: 180, easing: 'ease-in', fill: 'forwards' }
            );
            lAnim.onfinish = () => {
              lid.style.opacity = '0';
              lid.style.transform = '';
              lAnim.cancel();
            };
          }

          setBundlesHiddenUnderLid(false);
          bundleStartDelay = 190;
        }

        const currentBundles = [...bundlesStateRef.current].sort(
          (a, b) => a.slotIndex - b.slotIndex
        );

        addTimer(() => {
          currentBundles.forEach((b, idx) => {
            const el = bundleRefs.current.get(b.uid);
            if (!el) return;
            const rest = getBundleRestPos(b.design, b.slotIndex);
            el.animate(
              [
                { transform: `translate(${rest.x}px, ${rest.y}px) scale(1)`, opacity: 1 },
                {
                  transform: `translate(${rest.x}px, ${rest.y - 34}px) scale(0.86)`,
                  opacity: 0,
                },
              ],
              {
                duration: 220,
                delay: idx * 60,
                easing: 'cubic-bezier(0.3, 0, 0.7, 1)',
                fill: 'forwards',
              }
            );
          });
        }, bundleStartDelay);

        const totalTime = bundleStartDelay + Math.max(0, currentBundles.length - 1) * 60 + 230;
        addTimer(() => {
          reservedCountRef.current = 0;
          setBundles([]);
          setLandedCount(0);
          setIsPacked(false);
          setIsPacking(false);
          setOrderReady(false);
          setBundlesHiddenUnderLid(false);
          setIsResetting(false);
        }, totalTime);
      },
      [addTimer, clearAllTimers, getBundleRestPos, isPacked, isPacking, isPulling, isResetting, orderReady]
    );

    useImperativeHandle(
      ref,
      () => ({
        resetMachine: (instant = false) => handleReset(instant),
      }),
      [handleReset]
    );

    const knobSpriteStyle = useMemo(
      () => getSpriteStyle(ASSETS.parts, PARTS_BOXES.knob, 96),
      []
    );
    const leverSpriteStyle = useMemo(
      () => getSpriteStyle(ASSETS.parts, PARTS_BOXES.lever, 46),
      []
    );
    const lidSpriteStyle = useMemo(() => getLidSpriteStyle(), []);

    const canReset = (bundles.length > 0 || isPacked) && !isPulling && !isPacking && !isResetting;
    const canPack =
      (landedCount === 3 && !isPacked && !isPacking && !isPulling && !isRemoving && !isResetting) ||
      orderReady;
    const leversDisabled = bundles.length >= 3 || isPacked || isPacking || isResetting;
    const bundlesLive = !isPacked && !isPacking && !isPulling && !isRemoving && !isResetting;

    const totalTrioPrice = landedCount * TRIO_PAIR_PRICE_EGP;

    return (
      <section
        id="machine"
        aria-label="ماكينة القفازات التفاعلية"
        className="relative w-full overflow-hidden bg-[#EDE3D1]"
        style={
          {
            height: 'calc(100dvh - 56px)',
            minHeight: layout.isPortraitPhone ? '580px' : '540px',
            '--k': layout.k,
          } as React.CSSProperties
        }
      >
        <div ref={stageRef} className="relative h-full w-full">
          {/* Portrait Phone Control Card (#4A1D0E) positioned above machine */}
          {layout.isPortraitPhone && (
            <div
              ref={phoneCardRef}
              dir="rtl"
              style={{ top: `${layout.cardTop}px` }}
              className="absolute inset-x-4 z-20 rounded-2xl bg-[#4A1D0E] px-4 pt-4 pb-3.5 text-[#FFF4E6] shadow-[0_6px_18px_rgba(90,36,16,0.18)]"
            >
              <p className="text-sm font-medium text-[#FFF4E6]/95">
                اسحب الذراع واختر ثلاثية قفازاتك اليدوية.
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <select
                  aria-label="اختر المقاس"
                  value={selectedSize}
                  onChange={(e) => onChangeSize(e.target.value as SizeOption)}
                  className="panel-size-select h-[34px] w-[112px] rounded-[6px] border-[1.5px] border-[#FFF4E6]/75 bg-transparent pr-2.5 pl-6 text-sm font-semibold text-[#FFF4E6] focus-visible:outline-2 focus-visible:outline-[#FFF4E6]"
                >
                  {SIZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex flex-[1_1_calc(100%-140px)] items-baseline gap-2">
                  <span className="font-num text-sm font-semibold text-[#FFF4E6]/90">
                    {landedCount} / 3 أزواج
                  </span>
                  <span className="font-num text-xl font-bold text-[#FFF4E6]">
                    {formatEgp(totalTrioPrice)}
                  </span>
                </div>

                <div className="mr-auto flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="إعادة ضبط الثلاثية"
                    title="إعادة ضبط الثلاثية"
                    disabled={!canReset}
                    onClick={() => handleReset(false)}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-full border-[1.5px] border-[#FFF4E6]/75 bg-transparent text-[#FFF4E6] transition-colors hover:bg-[#FFF4E6]/12 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                  >
                    <ResetArrowIcon />
                  </button>

                  <button
                    type="button"
                    disabled={!canPack}
                    onClick={handlePackOrOrder}
                    className="h-[38px] rounded-lg bg-[#FFF4E6] px-4 font-ruqaa text-base font-bold text-[#5A2410] shadow-[0_2px_0_rgba(0,0,0,0.25)] transition-all hover:brightness-105 disabled:opacity-55 cursor-pointer disabled:cursor-default whitespace-nowrap"
                  >
                    {orderReady ? 'اطلب الآن' : 'غلّف ثلاثيتي'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 1400x933 Plate-Pixel Rig (strictly LTR geometry so every pixel matches the plate image) */}
          <div
            dir="ltr"
            className="machine-rig"
            style={{
              transform: `translate(${layout.x}px, ${layout.y}px) scale(${layout.k})`,
            }}
          >
            {/* SVG Horizontal Motion Blur Filter */}
            <svg
              width="0"
              height="0"
              aria-hidden="true"
              className="pointer-events-none absolute"
            >
              <defs>
                <filter id="rail-motion-blur" x="-10%" y="0%" width="120%" height="100%">
                  <feGaussianBlur ref={blurFilterRef} in="SourceGraphic" stdDeviation="0 0" />
                </filter>
              </defs>
            </svg>

            {/* Layer 1: Plate with horizontal edge mask */}
            <div
              aria-hidden="true"
              className="machine-plate-mask absolute inset-0 bg-no-repeat"
              style={{
                backgroundImage: `url(${ASSETS.plate})`,
                backgroundSize: '100% 100%',
              }}
            />

            {/* Layer 2: Window Clip & 8-Item Circular Rail */}
            <div
              className="absolute overflow-hidden"
              style={{
                left: '290px',
                top: '188px',
                width: '836px',
                height: '254px',
                borderRadius: '14px',
              }}
            >
              <div ref={railContainerRef} className="relative h-full w-full">
                {MITTEN_DESIGNS.map((design, idx) => {
                  const hangStyle = getSpriteStyle(ASSETS.hang, design.hangBox, 158);
                  return (
                    <div
                      key={design.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      className="absolute flex flex-col items-center"
                      style={{
                        top: '20px',
                        left: 0,
                        width: '158px',
                        height: '230px',
                        willChange: 'transform',
                      }}
                    >
                      <div
                        ref={(el) => {
                          hangSpriteRefs.current[idx] = el;
                        }}
                        style={{
                          ...hangStyle,
                          transformOrigin: '50% 6%',
                          willChange: 'transform, opacity',
                        }}
                      />
                      <span
                        dir="rtl"
                        className="font-ruqaa rig-mitten-label absolute bottom-[4px] left-1/2 -translate-x-1/2 whitespace-nowrap font-bold tracking-[0.01em] text-[#3D2A20]"
                      >
                        {design.nameAr}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Layer 3: Glass Sheen Overlay */}
            <div
              aria-hidden="true"
              className="machine-glass-sheen pointer-events-none absolute"
              style={{
                left: '290px',
                top: '188px',
                width: '836px',
                height: '254px',
                borderRadius: '14px',
              }}
            />

            {/* Layer 4: Cream SVG Left Arrow next to Knob */}
            <svg
              aria-hidden="true"
              viewBox="0 0 30 30"
              fill="none"
              className="pointer-events-none absolute"
              style={{ left: '300px', top: '78px', width: '30px', height: '30px' }}
            >
              <path
                d="M23 15H7M7 15L14 8M7 15L14 22"
                stroke="#FFF4E6"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* Layer 5: Chrome Knob Dial + Raised Grip Bar */}
            <button
              type="button"
              aria-label="لف البكرة لعرض المزيد من القفازات"
              onClick={handleTurnKnob}
              className="knob-btn absolute cursor-pointer rounded-full border-0 bg-transparent p-0"
              style={{
                left: '350px',
                top: '46px',
                width: '96px',
                height: '96px',
              }}
            >
              <div
                ref={knobGroupRef}
                className="relative h-full w-full"
                style={{ willChange: 'transform' }}
              >
                <div style={knobSpriteStyle} className="pointer-events-none" />
                <div
                  className="knob-grip-bar pointer-events-none absolute"
                  style={{
                    left: '37px',
                    top: '7px',
                    width: '22px',
                    height: '82px',
                    borderRadius: '11px',
                  }}
                >
                  <div
                    className="knob-center-stud absolute rounded-full"
                    style={{
                      left: '5px',
                      top: '35px',
                      width: '12px',
                      height: '12px',
                    }}
                  />
                </div>
              </div>
            </button>

            {/* Layer 6: Knob Caption */}
            <div
              dir="rtl"
              className="font-ruqaa rig-knob-caption pointer-events-none absolute -translate-x-1/2 whitespace-nowrap font-bold text-[#FFF4E6]"
              style={{ left: '398px', top: '150px' }}
            >
              لف للمزيد
            </div>

            {/* Layer 7: Dark Rust-Brown Display Panel Contents */}
            <div
              dir="rtl"
              className="absolute text-[#FFF4E6]"
              style={{
                left: '672px',
                top: '56px',
                width: '432px',
                height: '90px',
              }}
            >
              {layout.isPortraitPhone ? (
                <h1
                  className="font-ruqaa rig-panel-title-phone absolute inset-x-0 text-center font-bold leading-none text-[#FFF4E6]"
                  style={{ top: '24px' }}
                >
                  ثلاثية قفازاتك
                </h1>
              ) : (
                <>
                  <h1 className="font-ruqaa m-0 text-[30px] font-bold leading-[1.05] text-[#FFF4E6]">
                    ثلاثية قفازاتك
                  </h1>
                  <p className="mt-[4px] mb-0 text-[13.5px] font-medium text-[#FFF4E6]/95">
                    اسحب الذراع واختر ثلاثيتك بخصم خاص.
                  </p>

                  {/* Size Select + Counter & Price Row */}
                  <div className="mt-[8px] flex items-center gap-[12px]">
                    <select
                      aria-label="اختر المقاس"
                      value={selectedSize}
                      onChange={(e) => onChangeSize(e.target.value as SizeOption)}
                      className="panel-size-select h-[28px] w-[108px] cursor-pointer rounded-[5px] border-[1.5px] border-[#FFF4E6]/75 bg-transparent pr-[8px] pl-[24px] text-[13.5px] font-semibold text-[#FFF4E6] focus-visible:outline-2 focus-visible:outline-[#FFF4E6]"
                    >
                      {SIZE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-baseline gap-[8px]">
                      <span className="font-num text-[14px] font-semibold text-[#FFF4E6]/95">
                        {landedCount} / 3 أزواج
                      </span>
                      <span className="font-num text-[21px] font-extrabold text-[#FFF4E6]">
                        {formatEgp(totalTrioPrice)}
                      </span>
                    </div>
                  </div>

                  {/* Reset Button */}
                  <button
                    type="button"
                    aria-label="إعادة ضبط الثلاثية"
                    title="إعادة ضبط الثلاثية"
                    disabled={!canReset}
                    onClick={() => handleReset(false)}
                    className="absolute flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#FFF4E6]/75 bg-transparent text-[#FFF4E6] transition-colors hover:bg-[#FFF4E6]/12 disabled:cursor-default disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-[#FFF4E6]"
                    style={{ left: '124px', top: '49px' }}
                  >
                    <ResetArrowIcon />
                  </button>

                  {/* Main CTA Button: Pack My Trio -> Order Now */}
                  <button
                    type="button"
                    disabled={!canPack}
                    onClick={handlePackOrOrder}
                    className="font-ruqaa absolute flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] bg-[#FFF4E6] px-[15px] text-[16px] font-bold text-[#5A2410] shadow-[0_2px_0_rgba(0,0,0,0.25)] transition-all hover:brightness-105 disabled:cursor-default disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E6] whitespace-nowrap"
                    style={{ left: '0px', top: '46px' }}
                  >
                    {orderReady ? 'اطلب الآن' : 'غلّف ثلاثيتي'}
                  </button>
                </>
              )}
            </div>

            {/* Layer 8: Five Levers */}
            {SLOT_X.map((cx, colIdx) => (
              <button
                key={cx}
                type="button"
                aria-label={`اسحب الذراع ${colIdx + 1}`}
                aria-disabled={leversDisabled ? 'true' : undefined}
                onClick={() => handlePullLever(colIdx)}
                className={`absolute border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#FFF4E6] rounded-lg ${
                  leversDisabled ? 'cursor-default' : 'cursor-pointer'
                }`}
                style={{
                  left: `${cx - 37}px`,
                  top: '452px',
                  width: '74px',
                  height: '136px',
                }}
              >
                <div
                  ref={(el) => {
                    leverSpriteRefs.current[colIdx] = el;
                  }}
                  style={{
                    ...leverSpriteStyle,
                    position: 'absolute',
                    left: '14px',
                    top: '0px',
                    transformOrigin: '50% 83%',
                    willChange: 'transform',
                  }}
                />
              </button>
            ))}

            {/* Layer 9: Tray Layer (Folded Bundles inside the 3 compartments) */}
            <div className="pointer-events-none absolute inset-0">
              {bundles.map((bundle) => {
                const rest = getBundleRestPos(bundle.design, bundle.slotIndex);
                const rollStyle = getSpriteStyle(ASSETS.roll, bundle.design.rollBox, 132);
                return (
                  <button
                    key={bundle.uid}
                    ref={(el) => {
                      if (el) {
                        bundleRefs.current.set(bundle.uid, el);
                      } else {
                        bundleRefs.current.delete(bundle.uid);
                      }
                    }}
                    type="button"
                    aria-label={`إزالة ${bundle.design.nameAr}`}
                    disabled={!bundlesLive}
                    onClick={() => handleRemoveBundle(bundle.uid)}
                    className={`bundle-btn absolute border-0 bg-transparent p-0 ${
                      bundlesLive ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                    }`}
                    style={{
                      left: 0,
                      top: 0,
                      width: '132px',
                      height: `${rest.h}px`,
                      transform: `translate(${rest.x}px, ${rest.y}px)`,
                      visibility: bundlesHiddenUnderLid ? 'hidden' : 'visible',
                      willChange: 'transform, opacity',
                    }}
                  >
                    <div style={rollStyle} className="pointer-events-none" />
                    <span
                      aria-hidden="true"
                      className="bundle-remove-badge absolute top-[2px] right-[4px] flex items-center justify-center rounded-full bg-[#5A2410] text-[#FFF4E6] shadow-[0_2px_4px_rgba(90,36,16,0.3)]"
                      style={{
                        width: 'max(28px, calc(20px / var(--k)))',
                        height: 'max(28px, calc(20px / var(--k)))',
                        fontSize: 'max(16px, calc(12px / var(--k)))',
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Layer 10: Tray Front Wall Clip Overlay (so bundles sink inside the box) */}
            <div
              aria-hidden="true"
              className="tray-front-wall-clip pointer-events-none absolute inset-0 bg-no-repeat"
              style={{
                backgroundImage: `url(${ASSETS.plate})`,
                backgroundSize: '100% 100%',
              }}
            />

            {/* Layer 11: Gift Lid with Tangerine Satin Ribbon Bow */}
            <div
              ref={lidRef}
              aria-hidden="true"
              className="pointer-events-none absolute"
              style={{
                left: '404px',
                top: '604px',
                opacity: 0,
                transformOrigin: '50% 70%',
                willChange: 'transform, opacity',
                ...lidSpriteStyle,
              }}
            />

            {/* Layer 12: Order Pill "اطلب الآن" */}
            <button
              ref={orderPillRef}
              type="button"
              dir="rtl"
              onClick={handlePackOrOrder}
              disabled={!orderReady}
              className={`font-ruqaa rig-order-pill-text absolute flex h-[34px] items-center justify-center rounded-full bg-[#5A2410] px-[20px] font-bold text-[#FFF4E6] shadow-[0_3px_8px_rgba(90,36,16,0.25)] transition-colors hover:bg-[#E8742A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E6] whitespace-nowrap ${
                orderReady ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
              }`}
              style={{
                left: '700px',
                top: '790px',
                transform: 'translateX(-50%)',
                opacity: 0,
              }}
            >
              اطلب الآن
            </button>
          </div>

          {/* Quiet Scroll Hint to Full Storefront */}
          <a
            href="#shop"
            className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 inline-flex items-center gap-1.5 px-3 py-1 text-xs sm:text-sm font-semibold text-[#5A2410]/75 hover:text-[#E8742A] transition-colors whitespace-nowrap"
          >
            <span>تصفّح المتجر الكامل والمنتجات الشتوية</span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    );
  }
);

function ResetArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.2 6.5A5.2 5.2 0 1 1 4.4 11.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M2.5 3.6V6.9H5.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
