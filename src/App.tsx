import { useCallback, useEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import {
  VendingMachineHero,
  type VendingMachineHandle,
} from './components/VendingMachineHero';
import { StorefrontSection } from './components/StorefrontSection';
import { CraftsmanshipSection } from './components/CraftsmanshipSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal, type CheckoutPayload } from './components/CheckoutModal';
import {
  TRIO_PAIR_PRICE_EGP,
  type CartItem,
  type MittenDesign,
  type SizeOption,
  type StoreProduct,
} from './data/catalog';

const CART_STORAGE_KEY = 'mitt_machine_eg_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const machineRef = useRef<VendingMachineHandle | null>(null);

  const [selectedSize, setSelectedSize] = useState<SizeOption>('أطفال M');
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutPayload, setCheckoutPayload] = useState<CheckoutPayload | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const handleAddProductToCart = useCallback(
    (product: StoreProduct, size: string, quantity: number) => {
      const key = `prod:${product.id}:${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.cartKey === key);
        if (existing) {
          return prev.map((i) =>
            i.cartKey === key ? { ...i, quantity: i.quantity + quantity } : i
          );
        }
        return [
          ...prev,
          {
            cartKey: key,
            kind: 'product',
            productId: product.id,
            nameAr: product.nameAr,
            size,
            unitPriceEgp: product.priceEgp,
            quantity,
            imageUrl: product.imageUrl,
            mittenDesign: product.mittenDesign,
          },
        ];
      });
      showToast(`أُضيف "${product.nameAr}" إلى سلة التسوق`);
    },
    [showToast]
  );

  const handleAddTrioToCart = useCallback(
    (designs: MittenDesign[], size: SizeOption) => {
      const signature = designs.map((d) => d.id).join('+');
      const key = `trio:${signature}:${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.cartKey === key);
        if (existing) {
          return prev.map((i) =>
            i.cartKey === key ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [
          ...prev,
          {
            cartKey: key,
            kind: 'trio',
            nameAr: 'ثلاثية قفازات الماكينة (علبة هدايا)',
            size,
            unitPriceEgp: designs.length * TRIO_PAIR_PRICE_EGP,
            quantity: 1,
            trioDesigns: designs,
          },
        ];
      });
      machineRef.current?.resetMachine(false);
      showToast('أُضيفت ثلاثية القفازات المغلفة إلى السلة');
      setIsCartOpen(true);
    },
    [showToast]
  );

  const handleUpdateQty = useCallback((cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveCartItem = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const handleApplyPromo = useCallback((code: string) => {
    const clean = code.trim().toUpperCase();
    if (clean === 'WARM10' || clean === 'WINTER10' || clean === 'MITT10') {
      setPromoCode(clean);
      setDiscountPercent(10);
      return { ok: true, message: 'تم تفعيل خصم 10% بنجاح!' };
    }
    setPromoCode('');
    setDiscountPercent(0);
    return { ok: false, message: 'الكود غير صالح. جرّب WARM10 لخصم 10%.' };
  }, []);

  const handleOrderTrioFromMachine = useCallback(
    (designs: MittenDesign[], size: SizeOption) => {
      setCheckoutPayload({ mode: 'machine-trio', designs, size });
    },
    []
  );

  const handleProceedCartCheckout = useCallback(() => {
    if (cart.length === 0) return;
    setIsCartOpen(false);
    setCheckoutPayload({ mode: 'cart', items: cart, discountPercent });
  }, [cart, discountPercent]);

  const handleOrderCompleted = useCallback((mode: 'machine-trio' | 'cart') => {
    if (mode === 'machine-trio') {
      machineRef.current?.resetMachine(true);
    } else {
      setCart([]);
      setPromoCode('');
      setDiscountPercent(0);
    }
  }, []);

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#EDE3D1] text-[#5A2410]">
      {/* Main Content Wrapper (blurs smoothly when Checkout Modal opens) */}
      <div className="stage-blur-wrapper">
        <Navbar cartCount={totalCartItems} onOpenCart={() => setIsCartOpen(true)} />

        <main>
          <VendingMachineHero
            ref={machineRef}
            selectedSize={selectedSize}
            onChangeSize={setSelectedSize}
            onOrderTrio={handleOrderTrioFromMachine}
          />

          <StorefrontSection onAddToCart={handleAddProductToCart} />

          <CraftsmanshipSection />
        </main>

        <footer className="border-t border-[#5A2410]/10 bg-[#EDE3D1] py-10">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
            <div>
              <span className="font-ruqaa text-2xl font-bold text-[#5A2410]">ميت ماشين</span>
              <p className="mt-1 text-xs font-medium text-[#7A4A32]">
                محبوكات شتوية يدوية دافئة · التسعير بالجنيه المصري والشحن لجميع محافظات مصر
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#7A4A32]">
              <span>خيارات الدفع:</span>
              <span>الدفع عند الاستلام</span>
              <span aria-hidden="true">·</span>
              <span>إنستا باي</span>
              <span aria-hidden="true">·</span>
              <span>فودافون كاش</span>
              <span aria-hidden="true">·</span>
              <span>فوري</span>
              <span aria-hidden="true">·</span>
              <span>ميزة / فيزا / ماستركارد</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-xl bg-[#5A2410] px-5 py-2.5 text-sm font-semibold text-[#FFF4E6] shadow-[0_10px_28px_rgba(90,36,16,0.28)] whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {/* Slide-Over Shopping Bag Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        promoCode={promoCode}
        discountPercent={discountPercent}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onApplyPromo={handleApplyPromo}
        onProceedCheckout={handleProceedCartCheckout}
      />

      {/* Blurred-Backdrop Shipping & Egyptian Payment Checkout Modal */}
      <CheckoutModal
        payload={checkoutPayload}
        onClose={() => setCheckoutPayload(null)}
        onAddTrioToCartAndContinue={handleAddTrioToCart}
        onOrderCompleted={handleOrderCompleted}
      />
    </div>
  );
}
