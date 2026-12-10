import { useMemo, useState } from 'react';
import { Check, Eye, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import {
  ASSETS,
  PRODUCT_CATEGORIES,
  STORE_PRODUCTS,
  formatEgp,
  getSpriteStyle,
  type ProductCategory,
  type StoreProduct,
} from '../data/catalog';

interface StorefrontSectionProps {
  onAddToCart: (product: StoreProduct, size: string, quantity: number) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';

export function StorefrontSection({ onAddToCart }: StorefrontSectionProps) {
  const [category, setCategory] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);
  const [activeProduct, setActiveProduct] = useState<StoreProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [modalQty, setModalQty] = useState(1);
  const [spritePreviewMode, setSpritePreviewMode] = useState<'hang' | 'roll'>('hang');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = STORE_PRODUCTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.nameAr.toLowerCase().includes(q) ||
        p.categoryLabelAr.toLowerCase().includes(q) ||
        p.materialAr.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceEgp - b.priceEgp);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceEgp - a.priceEgp);
    }
    return [...list].sort((a, b) => a.featuredRank - b.featuredRank);
  }, [category, searchQuery, sortBy]);

  const handleOpenQuickView = (product: StoreProduct) => {
    setActiveProduct(product);
    setSelectedSize(product.sizes[0] ?? 'كبار S');
    setModalQty(1);
    setSpritePreviewMode('hang');
  };

  const handleQuickAdd = (product: StoreProduct) => {
    const defaultSize = product.sizes[1] ?? product.sizes[0] ?? 'كبار S';
    onAddToCart(product, defaultSize, 1);
    setQuickAddedId(product.id);
    window.setTimeout(() => {
      setQuickAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  };

  const handleModalAdd = () => {
    if (!activeProduct) return;
    onAddToCart(activeProduct, selectedSize || activeProduct.sizes[0], modalQty);
    setActiveProduct(null);
  };

  return (
    <section
      id="shop"
      aria-labelledby="shop-heading"
      className="w-full border-t border-[#5A2410]/10 bg-[#EDE3D1] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#A64B17]">
              تشكيلة الشتاء المحاكة يدوياً · تسعير بالجنيه المصري
            </p>
            <h2
              id="shop-heading"
              className="font-ruqaa mt-2 text-4xl sm:text-5xl font-bold text-[#5A2410] [text-wrap:balance]"
            >
              متجر الصوف والمحبوكات اليدوية
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#6E3E26]">
              اقتنِ كل تصميم بشكل فردي أو أكمل طقمك الشتوي بكوفيات، قبعات آيس كاب، جوارب صوف،
              وصناديق هدايا مغلفة بشريط الساتان اليوسفي.
            </p>
          </div>

          <div className="text-sm font-medium text-[#7A4A32] whitespace-nowrap">
            شحن مجاني للطلبات فوق{' '}
            <span className="font-num font-bold text-[#5A2410]">1,200 ج.م</span> داخل مصر
          </div>
        </div>

        {/* Filter Bar + Search + Sort */}
        <div
          id="gift-sets"
          className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Functional Segmented Category Controls */}
          <div
            role="tablist"
            aria-label="تصفية حسب الفئة"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-[#E2D3BC]/80 p-1.5"
          >
            {PRODUCT_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FFF8EF] text-[#5A2410] shadow-xs'
                      : 'text-[#6E3E26] hover:text-[#5A2410]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-60">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A4A32]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن قفاز، كوفية، هدية..."
                aria-label="ابحث في المتجر"
                className="h-10 w-full rounded-lg border border-[#5A2410]/15 bg-[#FFF8EF] pr-9 pl-3 text-sm font-medium text-[#5A2410] placeholder:text-[#9A7460] focus:border-[#E8742A] focus:outline-none"
              />
            </div>

            <select
              aria-label="ترتيب المنتجات"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 rounded-lg border border-[#5A2410]/15 bg-[#FFF8EF] px-3.5 text-sm font-semibold text-[#5A2410] focus:border-[#E8742A] focus:outline-none cursor-pointer"
            >
              <option value="featured">الأكثر مبيعاً وتميّزاً</option>
              <option value="price-asc">السعر: من الأقل إلى الأعلى</option>
              <option value="price-desc">السعر: من الأعلى إلى الأقل</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#5A2410]/10 bg-[#FFF8EF] p-12 text-center">
            <p className="font-ruqaa text-2xl font-bold text-[#5A2410]">
              لم نجد منتجات تطابق بحثك حالياً
            </p>
            <p className="mt-2 text-sm text-[#7A4A32]">
              جرّب البحث بكلمة أخرى أو استعرض جميع أقسام المتجر.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSearchQuery('');
              }}
              className="mt-5 rounded-lg bg-[#5A2410] px-5 py-2.5 text-sm font-semibold text-[#FFF4E6] hover:bg-[#E8742A] transition-colors cursor-pointer"
            >
              عرض كل المنتجات
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const isAdded = quickAddedId === product.id;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#5A2410]/10 bg-[#FFF8EF] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(90,36,16,0.09)]"
                >
                  {/* Uniform 4:3 Product Media Surface */}
                  <div
                    onClick={() => handleOpenQuickView(product)}
                    className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#F5ECDE]"
                  >
                    {product.imageType === 'photo' && product.imageUrl && !failedImages[product.id] ? (
                      <img
                        src={product.imageUrl}
                        alt={product.nameAr}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : product.imageType === 'sprite' && product.mittenDesign ? (
                      <div className="relative flex h-full w-full items-center justify-center p-4">
                        {/* Default hanging pair */}
                        <div
                          className="transition-opacity duration-200 group-hover:opacity-0"
                          style={getSpriteStyle(ASSETS.hang, product.mittenDesign.hangBox, 156)}
                        />
                        {/* Hover folded bundle preview */}
                        <div
                          className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                          aria-hidden="true"
                        >
                          <div
                            style={getSpriteStyle(ASSETS.roll, product.mittenDesign.rollBox, 168)}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F3E5CF] to-[#E6D1B3] p-6 text-center">
                        <span className="font-ruqaa text-2xl font-bold text-[#5A2410]">
                          {product.nameAr}
                        </span>
                      </div>
                    )}

                    {/* Quick View affordance button */}
                    <button
                      type="button"
                      aria-label={`معاينة سريعة لـ ${product.nameAr}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenQuickView(product);
                      }}
                      className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF8EF]/92 text-[#5A2410] opacity-0 shadow-xs transition-all group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#E8742A] hover:text-[#FFF4E6] cursor-pointer"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Card Details — clean unboxed metadata, Ruq'ah title, tabular EGP price */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B5A3E]">
                      <span>{product.categoryLabelAr}</span>
                      {product.tagAr && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#C25416]">{product.tagAr}</span>
                        </>
                      )}
                    </div>

                    <h3
                      onClick={() => handleOpenQuickView(product)}
                      className="font-ruqaa mt-1.5 cursor-pointer text-2xl font-bold text-[#5A2410] hover:text-[#E8742A] transition-colors"
                    >
                      {product.nameAr}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#7A4A32]">
                      {product.materialAr}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-3 pt-5 border-t border-[#5A2410]/8">
                      <div className="flex items-baseline gap-2">
                        <span className="font-num text-xl font-bold text-[#5A2410]">
                          {formatEgp(product.priceEgp)}
                        </span>
                        {product.oldPriceEgp && (
                          <span className="font-num text-sm text-[#9A7460] line-through">
                            {formatEgp(product.oldPriceEgp)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          isAdded
                            ? 'bg-[#2E6B47] text-[#FFF4E6]'
                            : 'bg-[#E8742A] text-[#FFF4E6] hover:bg-[#D1621D]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>تمت الإضافة</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                            <span>أضف للسلة</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Quick View Modal (Contiguous Purchase Module) */}
      {activeProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          onClick={() => setActiveProduct(null)}
          className="modal-overlay-animate fixed inset-0 z-50 flex items-center justify-center bg-[#3B190B]/45 p-4 sm:p-6 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-[820px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[22px] bg-[#FFF8EF] shadow-[0_24px_60px_rgba(90,36,16,0.28)] md:grid-cols-2"
          >
            <button
              type="button"
              aria-label="إغلاق نافذة المنتج"
              onClick={() => setActiveProduct(null)}
              className="absolute left-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#E8742A] text-[#FFF4E6] hover:bg-[#D1621D] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Gallery Column */}
            <div className="flex flex-col items-center justify-center bg-[#F4E4D0] p-6 sm:p-8">
              {activeProduct.imageType === 'photo' && activeProduct.imageUrl ? (
                <img
                  src={activeProduct.imageUrl}
                  alt={activeProduct.nameAr}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                />
              ) : activeProduct.mittenDesign ? (
                <div className="flex flex-col items-center">
                  <div className="flex h-[240px] items-center justify-center">
                    {spritePreviewMode === 'hang' ? (
                      <div
                        style={getSpriteStyle(ASSETS.hang, activeProduct.mittenDesign.hangBox, 185)}
                      />
                    ) : (
                      <div
                        style={getSpriteStyle(ASSETS.roll, activeProduct.mittenDesign.rollBox, 195)}
                      />
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-1 rounded-lg bg-[#E4D1B8] p-1">
                    <button
                      type="button"
                      onClick={() => setSpritePreviewMode('hang')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                        spritePreviewMode === 'hang'
                          ? 'bg-[#FFF8EF] text-[#5A2410]'
                          : 'text-[#6E3E26]'
                      }`}
                    >
                      شكل التعليق
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpritePreviewMode('roll')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                        spritePreviewMode === 'roll'
                          ? 'bg-[#FFF8EF] text-[#5A2410]'
                          : 'text-[#6E3E26]'
                      }`}
                    >
                      مُطبّق داخل العلبة
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Purchase Module Column */}
            <div className="flex flex-col p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8B5A3E]">
                <span>{activeProduct.categoryLabelAr}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#2E6B47]">متوفر للشحن الفوري</span>
              </div>

              <h3
                id="pdp-title"
                className="font-ruqaa mt-2 text-3xl font-bold text-[#5A2410]"
              >
                {activeProduct.nameAr}
              </h3>

              <div className="mt-3 flex items-baseline gap-2.5">
                <span className="font-num text-2xl font-extrabold text-[#E8742A]">
                  {formatEgp(activeProduct.priceEgp)}
                </span>
                {activeProduct.oldPriceEgp && (
                  <span className="font-num text-sm text-[#9A7460] line-through">
                    {formatEgp(activeProduct.oldPriceEgp)}
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#6E3E26]">
                {activeProduct.descriptionAr}
              </p>

              <p className="mt-3 text-xs font-medium text-[#8B5A3E]">
                الخامة: {activeProduct.materialAr}
              </p>

              {/* Size Selector */}
              <div className="mt-5">
                <label className="block text-xs font-semibold text-[#7A4A32]">
                  اختر المقاس:
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {activeProduct.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedSize === sz
                          ? 'border-[#E8742A] bg-[#E8742A] text-[#FFF4E6]'
                          : 'border-[#E2CDB0] bg-white text-[#5A2410] hover:border-[#E8742A]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity Stepper + Add to Bag */}
              <div className="mt-6 flex items-center gap-3 pt-4 border-t border-[#5A2410]/10">
                <div className="flex items-center rounded-lg border border-[#E2CDB0] bg-white">
                  <button
                    type="button"
                    aria-label="تقليل الكمية"
                    onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-10 items-center justify-center text-[#5A2410] hover:text-[#E8742A] cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="font-num w-8 text-center text-sm font-bold text-[#5A2410]">
                    {modalQty}
                  </span>
                  <button
                    type="button"
                    aria-label="زيادة الكمية"
                    onClick={() => setModalQty((q) => Math.min(10, q + 1))}
                    className="flex h-11 w-10 items-center justify-center text-[#5A2410] hover:text-[#E8742A] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleModalAdd}
                  className="font-ruqaa flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#E8742A] px-5 text-lg font-bold text-[#FFF4E6] transition-colors hover:bg-[#D1621D] cursor-pointer"
                >
                  <span>أضف للسلة — {formatEgp(activeProduct.priceEgp * modalQty)}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
