import type { CSSProperties } from 'react';

export const ASSETS = {
  plate:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261210_103633_9687a8d6-0ab3-4ff5-8989-c58ec3873260.png&w=2800&q=85',
  hang:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261210_103645_fb7f9431-e11b-4395-ae32-43058576cf4a.png&w=2400&q=85',
  roll:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261210_171719_27494e3c-aec5-41ff-997e-b029eb2fbc07.png&w=2000&q=85',
  parts:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261210_103707_d1362d91-7ad1-42bf-a45d-d081474ce617.png&w=2000&q=85',
} as const;

export const GENERATED_IMAGES = {
  scarf: '/src/assets/images/knit_scarf_tangerine_1796945493988.jpg',
  beanie: '/src/assets/images/knit_beanie_oat_1796945494965.jpg',
  socks: '/src/assets/images/knit_socks_fairisle_1796945497411.jpg',
  giftSet: '/src/assets/images/knit_gift_set_box_1796945495873.jpg',
  craftEditorial: '/src/assets/images/craft_yarn_editorial_1796945497686.jpg',
} as const;

export type SpriteBox = readonly [number, number, number, number];

export const PARTS_BOXES = {
  lever: [224, 408, 648, 1656] as SpriteBox,
  knob: [976, 760, 1672, 1456] as SpriteBox,
  lid: [1920, 696, 3696, 1552] as SpriteBox,
} as const;

export function getSpriteMetrics(box: SpriteBox, width: number) {
  const [x0, y0, x1, y1] = box;
  const s = width / (x1 - x0);
  const height = (y1 - y0) * s;
  return {
    width,
    height,
    bgSize: `${3840 * s}px auto`,
    bgPosition: `${-x0 * s}px ${-y0 * s}px`,
  };
}

export function getSpriteStyle(url: string, box: SpriteBox, width: number): CSSProperties {
  const m = getSpriteMetrics(box, width);
  return {
    width: `${m.width}px`,
    height: `${m.height}px`,
    backgroundImage: `url(${url})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: m.bgSize,
    backgroundPosition: m.bgPosition,
  };
}

export function getLidSpriteStyle(): CSSProperties {
  const sx = 592 / 1776;
  const sy = 176 / 856;
  return {
    width: '592px',
    height: '176px',
    backgroundImage: `url(${ASSETS.parts})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${3840 * sx}px ${2160 * sy}px`,
    backgroundPosition: `${-1920 * sx}px ${-696 * sy}px`,
  };
}

export interface MittenDesign {
  id: string;
  index: number;
  nameAr: string;
  nameEn: string;
  hangBox: SpriteBox;
  rollBox: SpriteBox;
  lookAr: string;
  priceEgp: number;
  materialAr: string;
  colorTone: string;
}

export const TRIO_PAIR_PRICE_EGP = 320; // Special vending machine trio rate per pair (3 pairs = 960 EGP)

export const MITTEN_DESIGNS: MittenDesign[] = [
  {
    id: 'oat-cable',
    index: 0,
    nameAr: 'ضفيرة الشوفان',
    nameEn: 'Oat Cable',
    hangBox: [80, 136, 840, 1008],
    rollBox: [108, 279, 863, 970],
    lookAr: 'غرزة ضفائر سميكة بلون الشوفان الدافئ مع خط بني عند المعصم',
    priceEgp: 360,
    materialAr: 'صوف ميرينو وقطن مصري 100%',
    colorTone: 'شوفان وبني دافئ',
  },
  {
    id: 'rust-rib',
    index: 1,
    nameAr: 'تضليعة الصدأ',
    nameEn: 'Rust Rib',
    hangBox: [1040, 136, 1792, 1016],
    rollBox: [1082, 278, 1802, 967],
    lookAr: 'حياكة مضلّعة مرنة بلون الصدأ البرتقالي الغني للدفء العميق',
    priceEgp: 350,
    materialAr: 'صوف طبيعي مضلّع فائق النعومة',
    colorTone: 'برتقالي صدئ',
  },
  {
    id: 'snow-isle',
    index: 2,
    nameAr: 'ندفة الثلج',
    nameEn: 'Snow Isle',
    hangBox: [2008, 144, 2776, 1016],
    rollBox: [2016, 274, 2753, 967],
    lookAr: 'نقشة شتوية كريمية مزينة بندفات ثلج بلون اليوسفي المشرق',
    priceEgp: 380,
    materialAr: 'صوف ميرينو مبطّن بطبقة دافئة',
    colorTone: 'كريمي ويوسفي',
  },
  {
    id: 'tangerine',
    index: 3,
    nameAr: 'يوسفي مقلّم',
    nameEn: 'Tangerine',
    hangBox: [2976, 144, 3744, 1016],
    rollBox: [2958, 275, 3710, 966],
    lookAr: 'اللون اليوسفي الأيقوني لمتجرنا مع تقليمات كريمية ناعمة',
    priceEgp: 360,
    materialAr: 'صوف ميرينو فاخر محبوك يدوياً',
    colorTone: 'يوسفي وكريمي',
  },
  {
    id: 'cocoa-dot',
    index: 4,
    nameAr: 'نقاط الكاكاو',
    nameEn: 'Cocoa Dot',
    hangBox: [80, 1128, 848, 1992],
    rollBox: [123, 1175, 874, 1888],
    lookAr: 'لون الكاكاو الشتوي العميق مرصّع بنقاط كريمية محاكة بإتقان',
    priceEgp: 370,
    materialAr: 'مزيج صوف الألباكا والقطن الناعم',
    colorTone: 'كاكاو وكريمي',
  },
  {
    id: 'cream-heart',
    index: 5,
    nameAr: 'قلوب الكريمة',
    nameEn: 'Cream Heart',
    hangBox: [1024, 1128, 1840, 1992],
    rollBox: [1086, 1178, 1834, 1885],
    lookAr: 'حياكة كريمية رقيقة تتخللها قلوب صغيرة دافئة بلون اليوسفي',
    priceEgp: 380,
    materialAr: 'صوف ميرينو ناعم مناسب للبشرة الحساسة',
    colorTone: 'كريمي وقلوب يوسفي',
  },
  {
    id: 'pumpkin-fleck',
    index: 6,
    nameAr: 'رشة اليقطين',
    nameEn: 'Pumpkin Fleck',
    hangBox: [2000, 1128, 2784, 1992],
    rollBox: [2012, 1180, 2758, 1889],
    lookAr: 'خيوط اليقطين البرتقالية المتداخلة مع رذاذ كريمي طبيعي',
    priceEgp: 360,
    materialAr: 'غزل تويد شتوي سميك ودافئ',
    colorTone: 'يقطيني مرشوش',
  },
  {
    id: 'fawn-zigzag',
    index: 7,
    nameAr: 'زجزاج الرمل',
    nameEn: 'Fawn Zigzag',
    hangBox: [2976, 1128, 3744, 1992],
    rollBox: [2961, 1181, 3702, 1887],
    lookAr: 'درجة الرمل الهادئة مع شريط زجزاج صدئ يمنح إطلالة تراثية أنيقة',
    priceEgp: 370,
    materialAr: 'صوف ميرينو مشطوف يدوياً',
    colorTone: 'رملي وصدئ',
  },
];

export const SIZE_OPTIONS = [
  { value: 'أطفال S', label: 'أطفال S' },
  { value: 'أطفال M', label: 'أطفال M' },
  { value: 'أطفال L', label: 'أطفال L' },
  { value: 'كبار S', label: 'كبار S' },
  { value: 'كبار M', label: 'كبار M' },
] as const;

export type SizeOption = (typeof SIZE_OPTIONS)[number]['value'];

export type ProductCategory = 'all' | 'mittens' | 'scarves' | 'beanies' | 'socks' | 'sets';

export const PRODUCT_CATEGORIES: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'mittens', label: 'قفازات محاكة' },
  { id: 'scarves', label: 'كوفيات وشالات' },
  { id: 'beanies', label: 'آيس كاب وقبعات' },
  { id: 'socks', label: 'جوارب صوف' },
  { id: 'sets', label: 'صناديق الهدايا' },
];

export interface StoreProduct {
  id: string;
  nameAr: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabelAr: string;
  priceEgp: number;
  oldPriceEgp?: number;
  materialAr: string;
  descriptionAr: string;
  sizes: string[];
  tagAr?: string;
  imageType: 'sprite' | 'photo';
  mittenDesign?: MittenDesign;
  imageUrl?: string;
  featuredRank: number;
}

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'gift-box-royal',
    nameAr: 'صندوق هدايا الدفء الملكي',
    category: 'sets',
    categoryLabelAr: 'صناديق الهدايا',
    priceEgp: 890,
    oldPriceEgp: 1020,
    materialAr: 'قفاز ضفيرة الشوفان + آيس كاب الصدأ + علبة ساتان',
    descriptionAr:
      'هدية شتوية متكاملة جاهزة للإهداء داخل صندوق كراميل فاخر مربوط بشريط ساتان يوسفي، تضم زوج قفازات ضفيرة الشوفان المحاكة يدوياً مع قبعة آيس كاب مضلّعة متناغمة.',
    sizes: ['أطفال M', 'كبار S', 'كبار M'],
    tagAr: 'الأكثر إهداءً',
    imageType: 'photo',
    imageUrl: GENERATED_IMAGES.giftSet,
    featuredRank: 1,
  },
  {
    id: 'scarf-tangerine-cable',
    nameAr: 'كوفية ضفيرة اليوسفي والشوفان',
    category: 'scarves',
    categoryLabelAr: 'كوفيات وشالات',
    priceEgp: 540,
    materialAr: 'صوف ميرينو سميك 195 سم مع شراشيب يدوية',
    descriptionAr:
      'كوفية شتوية طويلة محاكة بغرزة الضفيرة البارزة بدرجتي اليوسفي والشوفان الكريمي. تمنح دفئاً استثنائياً في ليالي الشتاء الباردة مع ملمس ناعم لا يسبب تحسساً.',
    sizes: ['مقاس موحّد (195 × 30 سم)'],
    tagAr: 'إصدار الموسم',
    imageType: 'photo',
    imageUrl: GENERATED_IMAGES.scarf,
    featuredRank: 2,
  },
  {
    id: 'beanie-oat-rust',
    nameAr: 'آيس كاب شوفان وصدأ مضلّع',
    category: 'beanies',
    categoryLabelAr: 'آيس كاب وقبعات',
    priceEgp: 390,
    materialAr: 'صوف طبيعي مضلّع بطيّة مزدوجة وكرة صوف',
    descriptionAr:
      'قبعة آيس كاب شتوية بضفائر مضلّعة مرنة تناسب مختلف المقاسات، بطيّة عريضة بلون الصدأ تحمي الأذنين وكرة بوم-بوم كثيفة مشغولة يدوياً.',
    sizes: ['أطفال (5-12 سنة)', 'كبار (مقاس مرن)'],
    imageType: 'photo',
    imageUrl: GENERATED_IMAGES.beanie,
    featuredRank: 3,
  },
  {
    id: 'socks-fairisle-wool',
    nameAr: 'جوارب صوف بنقشة ندفة الثلج',
    category: 'socks',
    categoryLabelAr: 'جوارب صوف',
    priceEgp: 260,
    materialAr: '80% صوف شتوي دافئ + 20% قطن مصري متين',
    descriptionAr:
      'جوارب منزلية وشتوية سميكة محاكة بنقشة فير آيل التراثية بدرجات الكريمي والكراميل واليوسفي، بكعب معزز لراحة تدوم طوال الشتاء.',
    sizes: ['36–39', '40–43', '44–46'],
    imageType: 'photo',
    imageUrl: GENERATED_IMAGES.socks,
    featuredRank: 4,
  },
  ...MITTEN_DESIGNS.map((m, i): StoreProduct => ({
    id: `mitten-${m.id}`,
    nameAr: `قفاز ${m.nameAr}`,
    category: 'mittens',
    categoryLabelAr: 'قفازات محاكة',
    priceEgp: m.priceEgp,
    materialAr: m.materialAr,
    descriptionAr: `${m.lookAr}. محبوك يدوياً بغرزة متماسكة تحبس الدفء وتسمح بتنفس اليدين، متوفر بمقاسات الأطفال والكبار.`,
    sizes: SIZE_OPTIONS.map((s) => s.value),
    tagAr: i === 0 ? 'الأكثر مبيعاً' : i === 2 ? 'نقشة شتوية' : undefined,
    imageType: 'sprite',
    mittenDesign: m,
    featuredRank: 5 + i,
  })),
];

export interface EgyptianGovernorate {
  name: string;
  shippingFeeEgp: number;
  etaAr: string;
}

export const EGYPT_GOVERNORATES: EgyptianGovernorate[] = [
  { name: 'القاهرة', shippingFeeEgp: 65, etaAr: '1–2 يوم عمل' },
  { name: 'الجيزة', shippingFeeEgp: 65, etaAr: '1–2 يوم عمل' },
  { name: 'الإسكندرية', shippingFeeEgp: 75, etaAr: '2–3 أيام عمل' },
  { name: 'القليوبية', shippingFeeEgp: 70, etaAr: '2–3 أيام عمل' },
  { name: 'الدقهلية', shippingFeeEgp: 75, etaAr: '2–3 أيام عمل' },
  { name: 'الشرقية', shippingFeeEgp: 75, etaAr: '2–3 أيام عمل' },
  { name: 'الغربية', shippingFeeEgp: 75, etaAr: '2–3 أيام عمل' },
  { name: 'المنوفية', shippingFeeEgp: 75, etaAr: '2–3 أيام عمل' },
  { name: 'البحيرة', shippingFeeEgp: 80, etaAr: '2–4 أيام عمل' },
  { name: 'بورسعيد', shippingFeeEgp: 80, etaAr: '2–3 أيام عمل' },
  { name: 'الإسماعيلية', shippingFeeEgp: 80, etaAr: '2–3 أيام عمل' },
  { name: 'السويس', shippingFeeEgp: 80, etaAr: '2–3 أيام عمل' },
  { name: 'دمياط', shippingFeeEgp: 80, etaAr: '2–4 أيام عمل' },
  { name: 'الفيوم', shippingFeeEgp: 80, etaAr: '2–4 أيام عمل' },
  { name: 'بني سويف', shippingFeeEgp: 85, etaAr: '3–4 أيام عمل' },
  { name: 'المنيا', shippingFeeEgp: 85, etaAr: '3–4 أيام عمل' },
  { name: 'أسيوط', shippingFeeEgp: 90, etaAr: '3–5 أيام عمل' },
  { name: 'سوهاج', shippingFeeEgp: 90, etaAr: '3–5 أيام عمل' },
  { name: 'قنا', shippingFeeEgp: 95, etaAr: '3–5 أيام عمل' },
  { name: 'الأقصر', shippingFeeEgp: 95, etaAr: '3–5 أيام عمل' },
  { name: 'أسوان', shippingFeeEgp: 95, etaAr: '4–5 أيام عمل' },
  { name: 'البحر الأحمر (الغردقة)', shippingFeeEgp: 95, etaAr: '3–4 أيام عمل' },
  { name: 'جنوب سيناء (شرم الشيخ)', shippingFeeEgp: 100, etaAr: '3–5 أيام عمل' },
  { name: 'مطروح والساحل الشمالي', shippingFeeEgp: 90, etaAr: '3–4 أيام عمل' },
];

export const FREE_SHIPPING_THRESHOLD_EGP = 1200;

export type PaymentMethodId = 'cod' | 'instapay' | 'wallet' | 'card' | 'fawry';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  titleAr: string;
  subtitleAr: string;
  badgeText: string;
}

export const PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'cod',
    titleAr: 'الدفع عند الاستلام',
    subtitleAr: 'ادفع نقداً أو بالبطاقة للمندوب عند استلام طلبك',
    badgeText: 'بدون رسوم إضافية',
  },
  {
    id: 'instapay',
    titleAr: 'إنستا باي — InstaPay',
    subtitleAr: 'تحويل فوري على mittmachine@instapay',
    badgeText: 'تأكيد فوري',
  },
  {
    id: 'wallet',
    titleAr: 'المحافظ الإلكترونية',
    subtitleAr: 'فودافون كاش · أورنج كاش · اتصالات كاش · وي باي',
    badgeText: 'تحويل سريع',
  },
  {
    id: 'card',
    titleAr: 'بطاقة بنكية (ميزة / فيزا / ماستركارد)',
    subtitleAr: 'دفع إلكتروني مشفّر وآمن بالعملة المصرية',
    badgeText: 'آمن 100%',
  },
  {
    id: 'fawry',
    titleAr: 'فوري — Fawry Pay',
    subtitleAr: 'احصل على كود دفع مرجعي وسدّد في أقرب منفذ فوري',
    badgeText: 'صالح 48 ساعة',
  },
];

export interface CartItem {
  cartKey: string;
  kind: 'product' | 'trio';
  nameAr: string;
  size: string;
  unitPriceEgp: number;
  quantity: number;
  productId?: string;
  imageUrl?: string;
  mittenDesign?: MittenDesign;
  trioDesigns?: MittenDesign[];
}

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}
