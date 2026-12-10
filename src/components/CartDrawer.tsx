import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  ASSETS,
  FREE_SHIPPING_THRESHOLD_EGP,
  formatEgp,
  getSpriteStyle,
  type CartItem,
} from '../data/catalog';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  promoCode: string;
  discountPercent: number;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onProceedCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  promoCode,
  discountPercent,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyPromo,
  onProceedCheckout,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPriceEgp * item.quantity, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - afterDiscount);
  const freeShippingProgress = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD_EGP) * 100);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onApplyPromo(promoInput);
    setPromoFeedback(res);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
      className="modal-overlay-animate fixed inset-0 z-50 flex justify-end bg-[#3B190B]/45 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[440px] flex-col bg-[#FFF8EF] shadow-[-12px_0_40px_rgba(90,36,16,0.22)]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#5A2410]/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#E8742A]" aria-hidden="true" />
            <h2
              id="cart-drawer-title"
              className="font-ruqaa text-2xl font-bold text-[#5A2410]"
            >
              سلة التسوق
            </h2>
          </div>

          <button
            type="button"
            aria-label="إغلاق السلة"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4E4D0] text-[#5A2410] hover:bg-[#E8742A] hover:text-[#FFF4E6] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {items.length > 0 && (
          <div className="border-b border-[#5A2410]/8 bg-[#F4E4D0]/65 px-5 py-3">
            <p className="text-xs font-semibold text-[#5A2410]">
              {remainingForFreeShipping === 0 ? (
                <span>تهانينا! طلبك مؤهل للشحن المجاني داخل مصر.</span>
              ) : (
                <span>
                  أضف منتجات بقيمة{' '}
                  <span className="font-num font-bold text-[#D9601E]">
                    {formatEgp(remainingForFreeShipping)}
                  </span>{' '}
                  للحصول على شحن مجاني داخل مصر.
                </span>
              )}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2CDB0]">
              <div
                className="h-full rounded-full bg-[#E8742A] transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F4E4D0] text-[#E8742A]">
                <ShoppingBag className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="font-ruqaa mt-4 text-2xl font-bold text-[#5A2410]">
                السلة فارغة حالياً
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#7A4A32]">
                كوّن ثلاثية قفازاتك من الماكينة التفاعلية أو تصفح الكوفيات والقبعات في المتجر.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="font-ruqaa mt-6 rounded-lg bg-[#5A2410] px-6 py-2.5 text-base font-bold text-[#FFF4E6] hover:bg-[#E8742A] transition-colors cursor-pointer"
              >
                متابعة التسوق
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#5A2410]/10">
              {items.map((item) => (
                <li key={item.cartKey} className="flex gap-3.5 py-4 first:pt-0">
                  {/* Thumbnail */}
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4E4D0] p-1.5">
                    {item.kind === 'trio' && item.trioDesigns ? (
                      <div className="flex items-center justify-center gap-0.5">
                        {item.trioDesigns.slice(0, 3).map((d, idx) => (
                          <div
                            key={`${d.id}-${idx}`}
                            style={getSpriteStyle(ASSETS.roll, d.rollBox, 24)}
                          />
                        ))}
                      </div>
                    ) : item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.nameAr}
                        referrerPolicy="no-referrer"
                        className="h-full w-full rounded-lg object-cover"
                      />
                    ) : item.mittenDesign ? (
                      <div style={getSpriteStyle(ASSETS.roll, item.mittenDesign.rollBox, 58)} />
                    ) : null}
                  </div>

                  {/* Info & Steppers */}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-ruqaa truncate text-lg font-bold text-[#5A2410]">
                        {item.nameAr}
                      </h3>
                      <button
                        type="button"
                        aria-label={`حذف ${item.nameAr}`}
                        onClick={() => onRemoveItem(item.cartKey)}
                        className="text-[#9A7460] hover:text-[#B91C1C] transition-colors cursor-pointer p-1"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-xs font-medium text-[#7A4A32]">
                      المقاس: {item.size}
                      {item.kind === 'trio' && item.trioDesigns
                        ? ` · ${item.trioDesigns.map((d) => d.nameAr).join('، ')}`
                        : ''}
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-2.5">
                      <div className="flex items-center rounded-lg border border-[#E2CDB0] bg-white">
                        <button
                          type="button"
                          aria-label="تقليل الكمية"
                          onClick={() => onUpdateQty(item.cartKey, -1)}
                          className="flex h-7 w-7 items-center justify-center text-[#5A2410] hover:text-[#E8742A] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-num w-7 text-center text-xs font-bold text-[#5A2410]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="زيادة الكمية"
                          onClick={() => onUpdateQty(item.cartKey, 1)}
                          className="flex h-7 w-7 items-center justify-center text-[#5A2410] hover:text-[#E8742A] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="font-num text-sm font-bold text-[#5A2410]">
                        {formatEgp(item.unitPriceEgp * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer: Promo Code + Totals + Checkout CTA */}
        {items.length > 0 && (
          <div className="border-t border-[#5A2410]/10 bg-[#F4E4D0]/55 p-5">
            <form onSubmit={handlePromoSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Tag
                  className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B5A3E]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="كود الخصم (جرّب WARM10)"
                  aria-label="كود الخصم"
                  className="h-10 w-full rounded-lg border border-[#E2CDB0] bg-white pr-8 pl-3 text-xs font-semibold text-[#5A2410] placeholder:text-[#9A7460] focus:border-[#E8742A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-10 rounded-lg border border-[#5A2410] px-3.5 text-xs font-bold text-[#5A2410] hover:bg-[#5A2410] hover:text-[#FFF4E6] transition-colors cursor-pointer whitespace-nowrap"
              >
                تطبيق
              </button>
            </form>

            {promoFeedback && (
              <p
                className={`mt-1.5 text-xs font-semibold ${
                  promoFeedback.ok ? 'text-[#2E6B47]' : 'text-[#B91C1C]'
                }`}
              >
                {promoFeedback.message}
              </p>
            )}

            <div className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#7A4A32]">
                <span>المجموع الفرعي</span>
                <span className="font-num font-semibold text-[#5A2410]">
                  {formatEgp(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#2E6B47]">
                  <span>خصم ({discountPercent}%)</span>
                  <span className="font-num font-semibold">- {formatEgp(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#7A4A32]">
                <span>الشحن داخل مصر</span>
                <span className="font-num font-semibold text-[#5A2410]">
                  {remainingForFreeShipping === 0 ? 'مجاني' : 'يُحسب حسب المحافظة'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#5A2410]/12 pt-2.5 text-base font-bold text-[#5A2410]">
                <span>الإجمالي التقديري</span>
                <span className="font-num text-lg font-extrabold text-[#E8742A]">
                  {formatEgp(afterDiscount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedCheckout}
              className="font-ruqaa mt-4 flex h-12 w-full items-center justify-center rounded-[10px] bg-[#E8742A] text-xl font-bold text-[#FFF4E6] shadow-[0_3px_10px_rgba(232,116,42,0.28)] transition-colors hover:bg-[#D1621D] cursor-pointer"
            >
              إتمام الطلب واختيار الدفع
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
