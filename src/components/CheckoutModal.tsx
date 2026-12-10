import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Check,
  Copy,
  CreditCard,
  Receipt,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  ASSETS,
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD_EGP,
  PAYMENT_METHODS,
  TRIO_PAIR_PRICE_EGP,
  formatEgp,
  getSpriteStyle,
  type CartItem,
  type MittenDesign,
  type PaymentMethodId,
  type SizeOption,
} from '../data/catalog';

export interface MachineTrioCheckout {
  mode: 'machine-trio';
  designs: MittenDesign[];
  size: SizeOption;
}

export interface CartCheckout {
  mode: 'cart';
  items: CartItem[];
  discountPercent: number;
}

export type CheckoutPayload = MachineTrioCheckout | CartCheckout;

interface CheckoutModalProps {
  payload: CheckoutPayload | null;
  onClose: () => void;
  onAddTrioToCartAndContinue?: (designs: MittenDesign[], size: SizeOption) => void;
  onOrderCompleted: (mode: 'machine-trio' | 'cart') => void;
}

const WALLET_PROVIDERS = ['فودافون كاش', 'أورنج كاش', 'اتصالات كاش', 'وي باي'] as const;

export function CheckoutModal({
  payload,
  onClose,
  onAddTrioToCartAndContinue,
  onOrderCompleted,
}: CheckoutModalProps) {
  const firstInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [governorate, setGovernorate] = useState(EGYPT_GOVERNORATES[0].name);
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cod');
  const [instapayRef, setInstapayRef] = useState('');
  const [walletProvider, setWalletProvider] = useState<(typeof WALLET_PROVIDERS)[number]>('فودافون كاش');
  const [walletPhone, setWalletPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderNumber: string;
    fawryCode?: string;
    totalEgp: number;
    etaAr: string;
    paymentTitle: string;
  } | null>(null);

  // Sync body.modal-open class for the 9px stage blur + Esc close + 140ms auto-focus
  useEffect(() => {
    if (!payload) {
      document.body.classList.remove('modal-open');
      return;
    }

    document.body.classList.add('modal-open');
    setSubmittedOrder(null);
    setFormError(null);

    const focusTimer = window.setTimeout(() => {
      firstInputRef.current?.focus();
    }, 140);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [payload, onClose]);

  const govInfo = useMemo(
    () => EGYPT_GOVERNORATES.find((g) => g.name === governorate) ?? EGYPT_GOVERNORATES[0],
    [governorate]
  );

  if (!payload) return null;

  const isMachineTrio = payload.mode === 'machine-trio';
  const subtotal = isMachineTrio
    ? payload.designs.length * TRIO_PAIR_PRICE_EGP
    : payload.items.reduce((sum, i) => sum + i.unitPriceEgp * i.quantity, 0);

  const discountPercent = isMachineTrio ? 0 : payload.discountPercent;
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  // Machine Trio includes complimentary Egypt delivery OR orders >= 1200 EGP get free delivery
  const freeShipping = isMachineTrio || afterDiscount >= FREE_SHIPPING_THRESHOLD_EGP;
  const shippingFee = freeShipping ? 0 : govInfo.shippingFeeEgp;
  const grandTotal = afterDiscount + shippingFee;

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1400);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim()) {
      setFormError('يرجى استكمال الاسم ورقم الموبايل والعنوان والمنطقة.');
      return;
    }

    if (paymentMethod === 'wallet' && walletPhone.trim().length < 10) {
      setFormError('يرجى إدخال رقم المحفظة الإلكترونية المحوّل منها.');
      return;
    }

    if (paymentMethod === 'card' && cardNumber.replace(/\s+/g, '').length < 12) {
      setFormError('يرجى إدخال رقم بطاقة بنكية صحيح.');
      return;
    }

    const orderNum = `MM-${Math.floor(1000 + Math.random() * 9000)}`;
    const fawryCode =
      paymentMethod === 'fawry'
        ? `784${Math.floor(100000 + Math.random() * 900000)}`
        : undefined;
    const methodObj = PAYMENT_METHODS.find((m) => m.id === paymentMethod);

    setSubmittedOrder({
      orderNumber: orderNum,
      fawryCode,
      totalEgp: grandTotal,
      etaAr: govInfo.etaAr,
      paymentTitle: methodObj?.titleAr ?? 'الدفع عند الاستلام',
    });

    // Notify parent to clear cart / reset machine after confirmation beat
    if (isMachineTrio) {
      window.setTimeout(() => {
        onOrderCompleted('machine-trio');
      }, 1300);
    } else {
      onOrderCompleted('cart');
    }
  };

  const resetFormFields = () => {
    setFullName('');
    setPhone('');
    setEmail('');
    setStreet('');
    setCity('');
    setInstapayRef('');
    setWalletPhone('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setSubmittedOrder(null);
    setFormError(null);
  };

  const handleCloseDone = () => {
    resetFormFields();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-heading"
      onClick={handleCloseDone}
      className="modal-overlay-animate fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#EFE3D2]/55 p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid w-full max-w-[900px] max-h-[calc(100dvh-24px)] sm:max-h-[calc(100dvh-48px)] overflow-y-auto overscroll-contain rounded-[20px] sm:rounded-[22px] bg-[#FFF8EF] shadow-[0_24px_60px_rgba(90,36,16,0.22)] md:grid-cols-[38%_62%]"
      >
        {/* Close Button (Always visible top-left in RTL) */}
        <button
          type="button"
          aria-label="إغلاق نافذة الطلب"
          onClick={handleCloseDone}
          className="absolute left-3 top-3 sm:left-[18px] sm:top-[18px] z-20 flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#E8742A] text-white transition-colors hover:bg-[#D1621D] cursor-pointer"
        >
          <X className="h-4 w-4 sm:h-4 sm:w-4" aria-hidden="true" />
        </button>

        {/* Left / Summary Column (#F4E4D0) */}
        <div className="min-w-0 bg-[#F4E4D0] px-[18px] pt-4 pb-4 pl-[56px] sm:p-7 flex flex-col gap-3.5">
          {/* Enamel Logo Chip */}
          <div className="flex items-start justify-between gap-3 md:flex-col">
            <div className="inline-flex flex-col rounded-[8px] border-2 border-[#E2CDB0] bg-[#F6E9D6] px-2.5 py-1.5 text-center shadow-[0_2px_0_rgba(90,36,16,0.12)]">
              <span className="font-ruqaa text-[17px] sm:text-[21px] font-bold leading-[1.05] text-[#D9601E]">
                ميت ماشين
              </span>
            </div>

            <h2 className="font-ruqaa text-[24px] sm:text-[30px] font-bold text-[#5A2410]">
              {isMachineTrio ? 'ثلاثية قفازاتك.' : 'ملخص طلبك.'}
            </h2>
          </div>

          {/* Visual Preview: 3 Folded Bundles for Machine Trio OR Itemized List for Cart */}
          {isMachineTrio ? (
            <>
              <div className="flex flex-wrap items-center justify-start gap-1.5 py-1">
                {payload.designs.map((design, idx) => (
                  <div
                    key={`${design.id}-${idx}`}
                    title={design.nameAr}
                    className="flex flex-col items-center"
                  >
                    <div
                      className="hidden sm:block"
                      style={getSpriteStyle(ASSETS.roll, design.rollBox, 76)}
                    />
                    <div
                      className="block sm:hidden"
                      style={getSpriteStyle(ASSETS.roll, design.rollBox, 54)}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[13px] sm:text-[14px] font-semibold text-[#7A4A32]">
                <p>
                  3 أزواج · {payload.size} ·{' '}
                  <span className="font-num font-bold text-[#5A2410]">
                    {formatEgp(subtotal)}
                  </span>
                </p>
                <p>مغلفة داخل علبة هدايا مربوطة بشريط ساتان يوسفي</p>
                <p className="text-xs text-[#2E6B47]">
                  شحن مجاني هدية على ثلاثيات الماكينة داخل مصر
                </p>
              </div>

              {onAddTrioToCartAndContinue && !submittedOrder && (
                <button
                  type="button"
                  onClick={() => {
                    onAddTrioToCartAndContinue(payload.designs, payload.size);
                    onClose();
                  }}
                  className="mt-1 self-start text-xs font-bold text-[#C25416] underline decoration-[#C25416]/45 underline-offset-4 hover:text-[#5A2410] transition-colors cursor-pointer"
                >
                  أو أضف الثلاثية للسلة وأكمل التسوق في المتجر
                </button>
              )}
            </>
          ) : (
            <div className="space-y-2.5 max-h-[240px] overflow-y-auto pl-1">
              {payload.items.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex items-center justify-between gap-2 text-xs sm:text-sm border-b border-[#5A2410]/8 pb-2 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="font-ruqaa truncate text-base font-bold text-[#5A2410]">
                      {item.nameAr}
                    </p>
                    <p className="text-xs text-[#7A4A32]">
                      {item.size} × <span className="font-num">{item.quantity}</span>
                    </p>
                  </div>
                  <span className="font-num shrink-0 font-bold text-[#5A2410]">
                    {formatEgp(item.unitPriceEgp * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Price Breakdown */}
          <div className="mt-auto space-y-1.5 border-t border-[#5A2410]/12 pt-3.5 text-sm">
            <div className="flex justify-between text-[#7A4A32]">
              <span>قيمة المنتجات</span>
              <span className="font-num font-semibold text-[#5A2410]">
                {formatEgp(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#2E6B47]">
                <span>خصم الكوبون ({discountPercent}%)</span>
                <span className="font-num font-semibold">- {formatEgp(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#7A4A32]">
              <span>الشحن ({govInfo.name})</span>
              <span className="font-num font-semibold text-[#5A2410]">
                {freeShipping ? 'مجاني' : formatEgp(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#5A2410]/12 pt-2 text-base font-bold text-[#5A2410]">
              <span>الإجمالي النهائي</span>
              <span className="font-num text-xl font-extrabold text-[#D9601E]">
                {formatEgp(grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Right / Shipping & Egyptian Payment Column */}
        <div className="min-w-0 px-[18px] py-5 sm:px-8 sm:py-7">
          {submittedOrder ? (
            <div className="flex h-full flex-col justify-center py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2E6B47]/15 text-[#2E6B47]">
                <Check className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="font-ruqaa mt-4 text-3xl font-bold text-[#5A2410]">
                طلبك في طريقه إليك ✓
              </h3>
              <p className="mt-2 text-sm text-[#7A4A32]">
                رقم الطلب:{' '}
                <span className="font-num font-bold text-[#5A2410]">
                  #{submittedOrder.orderNumber}
                </span>{' '}
                · يصلك خلال {submittedOrder.etaAr}
              </p>

              <div className="mt-5 rounded-xl border border-[#E6D3BC] bg-white p-4 text-right text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#7A4A32]">طريقة الدفع</span>
                  <span className="font-bold text-[#5A2410]">{submittedOrder.paymentTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A4A32]">المبلغ المستحق</span>
                  <span className="font-num font-extrabold text-[#E8742A]">
                    {formatEgp(submittedOrder.totalEgp)}
                  </span>
                </div>
                {submittedOrder.fawryCode && (
                  <div className="mt-2 rounded-lg bg-[#FFF4E6] p-3 text-center">
                    <p className="text-xs font-semibold text-[#7A4A32]">
                      كود الدفع المرجعي عبر فوري (صالح لمدة 48 ساعة):
                    </p>
                    <p className="font-num mt-1 text-2xl font-extrabold tracking-widest text-[#5A2410]">
                      {submittedOrder.fawryCode}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseDone}
                className="font-ruqaa mt-6 h-12 w-full rounded-[10px] bg-[#5A2410] text-lg font-bold text-[#FFF4E6] hover:bg-[#E8742A] transition-colors cursor-pointer"
              >
                العودة إلى المتجر
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h3
                id="checkout-modal-heading"
                className="font-ruqaa text-[26px] sm:text-[32px] font-bold leading-tight text-[#5A2410] sm:max-w-[85%]"
              >
                إلى أين نرسل طلبك؟
              </h3>

              {/* Shipping Form Fields */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label
                    htmlFor="ck-name"
                    className="mb-1 block text-[13px] font-semibold text-[#7A4A32]"
                  >
                    الاسم الكامل
                  </label>
                  <input
                    ref={firstInputRef}
                    id="ck-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="أحمد محمود"
                    className="h-[42px] sm:h-[40px] w-full rounded-[8px] border-[1.5px] border-[#E6D3BC] bg-white px-3 text-[16px] sm:text-[15px] font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="ck-phone"
                    className="mb-1 block text-[13px] font-semibold text-[#7A4A32]"
                  >
                    رقم الموبايل المصري
                  </label>
                  <input
                    id="ck-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010 1234 5678"
                    className="font-num h-[42px] sm:h-[40px] w-full rounded-[8px] border-[1.5px] border-[#E6D3BC] bg-white px-3 text-right text-[16px] sm:text-[15px] font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="ck-gov"
                    className="mb-1 block text-[13px] font-semibold text-[#7A4A32]"
                  >
                    المحافظة
                  </label>
                  <select
                    id="ck-gov"
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="h-[42px] sm:h-[40px] w-full rounded-[8px] border-[1.5px] border-[#E6D3BC] bg-white px-3 text-[15px] font-semibold text-[#5A2410] focus:border-[#E8742A] focus:outline-none cursor-pointer"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.name} value={g.name}>
                        {g.name} ({freeShipping ? 'مجاني' : formatEgp(g.shippingFeeEgp)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="ck-city"
                    className="mb-1 block text-[13px] font-semibold text-[#7A4A32]"
                  >
                    المدينة / الحي
                  </label>
                  <input
                    id="ck-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="المعادي / الشيخ زايد / سموحة"
                    className="h-[42px] sm:h-[40px] w-full rounded-[8px] border-[1.5px] border-[#E6D3BC] bg-white px-3 text-[16px] sm:text-[15px] font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                  />
                </div>

                <div className="min-w-0 sm:col-span-2">
                  <label
                    htmlFor="ck-street"
                    className="mb-1 block text-[13px] font-semibold text-[#7A4A32]"
                  >
                    العنوان بالتفصيل (الشارع، العمارة، الدور، الشقة)
                  </label>
                  <input
                    id="ck-street"
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="14 شارع 9، الدور الثالث، شقة 6"
                    className="h-[42px] sm:h-[40px] w-full rounded-[8px] border-[1.5px] border-[#E6D3BC] bg-white px-3 text-[16px] sm:text-[15px] font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                  />
                </div>

                <div className="min-w-0 sm:col-span-2">
                  <label
                    htmlFor="ck-email"
                    className="mb-1 block text-[13px] font-semibold text-[#7A4A32]"
                  >
                    البريد الإلكتروني (اختياري لمتابعة الشحنة)
                  </label>
                  <input
                    id="ck-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-[42px] sm:h-[40px] w-full rounded-[8px] border-[1.5px] border-[#E6D3BC] bg-white px-3 text-right text-[15px] font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Egyptian Local Payment Options */}
              <div className="mt-5">
                <p className="mb-2 text-[13px] font-bold text-[#5A2410]">
                  طريقة الدفع (بالجنيه المصري)
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method.id;
                    return (
                      <label
                        key={method.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-[10px] border-[1.5px] px-3 py-2.5 transition-colors ${
                          active
                            ? 'border-[#E8742A] bg-[#FFF4E6]'
                            : 'border-[#E6D3BC] bg-white hover:border-[#D9A77A]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.id}
                          checked={active}
                          onChange={() => setPaymentMethod(method.id)}
                          className="h-4 w-4 accent-[#E8742A]"
                        />
                        <PaymentIcon id={method.id} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#5A2410]">
                              {method.titleAr}
                            </span>
                            <span className="text-[11px] font-semibold text-[#A64B17] whitespace-nowrap">
                              {method.badgeText}
                            </span>
                          </div>
                          <p className="text-xs text-[#7A4A32]">{method.subtitleAr}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {/* Contextual Payment Sub-Panel */}
                {paymentMethod === 'instapay' && (
                  <div className="mt-2.5 rounded-[10px] border border-[#E6D3BC] bg-white p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F4E4D0]/70 px-3 py-2 text-xs">
                      <span className="font-semibold text-[#5A2410]">
                        عنوان الدفع:{' '}
                        <strong dir="ltr" className="font-num text-[#D9601E]">
                          mittmachine@instapay
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('ipa', 'mittmachine@instapay')}
                        className="inline-flex items-center gap-1 font-bold text-[#5A2410] hover:text-[#E8742A] cursor-pointer"
                      >
                        {copiedKey === 'ipa' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#2E6B47]" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>نسخ</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={instapayRef}
                      onChange={(e) => setInstapayRef(e.target.value)}
                      placeholder="أدخل عنوان إنستا باي الخاص بك أو رقم المرجع بعد التحويل"
                      className="h-9 w-full rounded-lg border border-[#E6D3BC] px-3 text-xs font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                    />
                  </div>
                )}

                {paymentMethod === 'wallet' && (
                  <div className="mt-2.5 rounded-[10px] border border-[#E6D3BC] bg-white p-3 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {WALLET_PROVIDERS.map((prov) => (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => setWalletProvider(prov)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                            walletProvider === prov
                              ? 'bg-[#5A2410] text-[#FFF4E6]'
                              : 'bg-[#F4E4D0] text-[#5A2410]'
                          }`}
                        >
                          {prov}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F4E4D0]/70 px-3 py-2 text-xs">
                      <span className="font-semibold text-[#5A2410]">
                        حوّل على الرقم:{' '}
                        <strong dir="ltr" className="font-num text-[#D9601E]">
                          01098765432
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('wallet', '01098765432')}
                        className="inline-flex items-center gap-1 font-bold text-[#5A2410] hover:text-[#E8742A] cursor-pointer"
                      >
                        {copiedKey === 'wallet' ? 'تم النسخ' : 'نسخ'}
                      </button>
                    </div>
                    <input
                      type="tel"
                      dir="ltr"
                      value={walletPhone}
                      onChange={(e) => setWalletPhone(e.target.value)}
                      placeholder="رقم محفظتك المحوّل منها (مثال: 010xxxxxxxx)"
                      className="font-num h-9 w-full rounded-lg border border-[#E6D3BC] px-3 text-right text-xs font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                    />
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-[10px] border border-[#E6D3BC] bg-white p-3">
                    <input
                      type="text"
                      dir="ltr"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="رقم البطاقة (16 رقم)"
                      className="font-num col-span-2 h-9 w-full rounded-lg border border-[#E6D3BC] px-3 text-right text-xs font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM / YY"
                      className="font-num h-9 w-full rounded-lg border border-[#E6D3BC] px-3 text-right text-xs font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                    />
                    <input
                      type="password"
                      dir="ltr"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="CVV"
                      className="font-num h-9 w-full rounded-lg border border-[#E6D3BC] px-3 text-right text-xs font-medium text-[#5A2410] focus:border-[#E8742A] focus:outline-none"
                    />
                  </div>
                )}

                {paymentMethod === 'fawry' && (
                  <p className="mt-2 rounded-[10px] border border-[#E6D3BC] bg-white px-3 py-2 text-xs text-[#6E3E26]">
                    بمجرد الضغط على تأكيد الطلب سيظهر لك كود دفع فوري مرجعي يمكنك السداد به في أي
                    فرع أو ماكينة فوري خلال 48 ساعة.
                  </p>
                )}
              </div>

              {formError && (
                <p className="mt-3 text-xs font-semibold text-[#B91C1C]" role="alert">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="font-ruqaa mt-4 flex h-[46px] w-full items-center justify-center rounded-[10px] bg-[#E8742A] text-[20px] font-bold text-white transition-colors hover:bg-[#D1621D] cursor-pointer"
              >
                {isMachineTrio
                  ? `أرسل ثلاثيتي الآن — ${formatEgp(grandTotal)}`
                  : `تأكيد الطلب — ${formatEgp(grandTotal)}`}
              </button>

              <p className="mt-2.5 text-center text-[12px] font-medium text-[#9A7460]">
                شحن سريع لجميع محافظات مصر خلال {govInfo.etaAr} · استبدال مجاني خلال 14 يوماً.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function PaymentIcon({ id }: { id: PaymentMethodId }) {
  const cls = 'h-4 w-4 shrink-0 text-[#E8742A]';
  switch (id) {
    case 'cod':
      return <Banknote className={cls} aria-hidden="true" />;
    case 'instapay':
      return <Smartphone className={cls} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={cls} aria-hidden="true" />;
    case 'card':
      return <CreditCard className={cls} aria-hidden="true" />;
    case 'fawry':
      return <Receipt className={cls} aria-hidden="true" />;
  }
}
