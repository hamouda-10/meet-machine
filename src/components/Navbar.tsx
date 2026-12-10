import { ShoppingBag } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({ cartCount, onOpenCart }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 w-full bg-[#EDE3D1]/92 backdrop-blur-md border-b border-[#5A2410]/10">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark in Ruq'ah */}
        <a
          href="#machine"
          className="font-ruqaa text-2xl sm:text-[26px] font-bold text-[#5A2410] hover:text-[#E8742A] transition-colors whitespace-nowrap shrink-0"
        >
          ميت ماشين
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-[15px] font-semibold text-[#5A2410]/85"
        >
          <a
            href="#machine"
            className="hover:text-[#E8742A] transition-colors whitespace-nowrap shrink-0"
          >
            الماكينة التفاعلية
          </a>
          <a
            href="#shop"
            className="hover:text-[#E8742A] transition-colors whitespace-nowrap shrink-0"
          >
            المتجر
          </a>
          <a
            href="#gift-sets"
            className="hover:text-[#E8742A] transition-colors whitespace-nowrap shrink-0"
          >
            صناديق الهدايا
          </a>
          <a
            href="#story"
            className="hover:text-[#E8742A] transition-colors whitespace-nowrap shrink-0"
          >
            حكاية الصوف
          </a>
        </nav>

        {/* Zone 3: 1 primary action (Shopping Bag) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`فتح سلة التسوق، ${cartCount} منتجات`}
            className="inline-flex items-center gap-2.5 rounded-lg bg-[#5A2410] px-4 py-2 text-sm font-semibold text-[#FFF4E6] shadow-[0_2px_0_rgba(90,36,16,0.22)] transition-all hover:bg-[#E8742A] active:translate-y-px cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8742A]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>السلة</span>
            <span className="font-num font-bold text-[#FFF4E6]/95">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
