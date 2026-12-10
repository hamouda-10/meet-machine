import { useState } from 'react';
import { GENERATED_IMAGES } from '../data/catalog';

export function CraftsmanshipSection() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="story"
      aria-labelledby="story-heading"
      className="w-full border-t border-[#5A2410]/10 bg-[#F4E4D0] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          {/* Editorial Media */}
          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border border-[#5A2410]/10 bg-[#E6D4BC]">
              {!imgFailed ? (
                <img
                  src={GENERATED_IMAGES.craftEditorial}
                  alt="خيوط صوف الميرينو الملونة وإبر الحياكة الخشبية على طاولة العمل"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover min-h-[280px]"
                />
              ) : (
                <div className="flex h-full min-h-[280px] items-center justify-center p-8 text-center">
                  <span className="font-ruqaa text-3xl font-bold text-[#5A2410]">
                    غزل يدوي بدفء شتوي أصيل
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Story & Quantitative Craft Proof */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-semibold text-[#A64B17]">حكاية الصوف والحرفية</p>
            <h2
              id="story-heading"
              className="font-ruqaa mt-2 text-4xl sm:text-5xl font-bold text-[#5A2410] [text-wrap:balance]"
            >
              خيوط دافئة تُنسج بحب لكل شتاء
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#6E3E26]">
              في ميت ماشين، نختار خيوط صوف الميرينو والقطن المصري الفاخر بعناية لنصنع قفازات
              وكوفيات وقبعات تدوم لسنوات. كل ثلاثية تختارها من الماكينة تصلُك داخل علبة كراميل
              أنيقة مربوطة بشريط ساتان يوسفي جاهزة للإهداء أو الاستخدام الفوري.
            </p>

            {/* Clean Typographic Craft Specs (no pill boxes or thick left borders) */}
            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#5A2410]/12 pt-6 sm:grid-cols-3">
              <div>
                <div className="font-num text-2xl font-extrabold text-[#5A2410]">100%</div>
                <p className="mt-1 text-sm font-medium text-[#7A4A32]">
                  خيوط طبيعية ناعمة مقاومة للوبر
                </p>
              </div>
              <div>
                <div className="font-num text-2xl font-extrabold text-[#5A2410]">24 محافظة</div>
                <p className="mt-1 text-sm font-medium text-[#7A4A32]">
                  توصيل سريع خلال 1–4 أيام عمل
                </p>
              </div>
              <div>
                <div className="font-num text-2xl font-extrabold text-[#5A2410]">5 طرق دفع</div>
                <p className="mt-1 text-sm font-medium text-[#7A4A32]">
                  إنستا باي، محافظ، فوري، بطاقات، واستلام
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#machine"
                className="font-ruqaa inline-flex items-center justify-center rounded-lg bg-[#5A2410] px-6 py-3 text-lg font-bold text-[#FFF4E6] transition-colors hover:bg-[#E8742A]"
              >
                جرّب الماكينة وكوّن ثلاثيتك
              </a>
              <a
                href="#shop"
                className="inline-flex items-center justify-center px-3 py-2 text-sm font-semibold text-[#5A2410] underline decoration-[#5A2410]/35 underline-offset-4 hover:text-[#E8742A] hover:decoration-[#E8742A] transition-colors"
              >
                استعرض الكوفيات وصناديق الهدايا
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
