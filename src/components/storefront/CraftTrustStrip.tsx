'use client';

import { Award, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export function CraftTrustStrip() {
  const { dict } = useI18n();

  const items = [
    {
      Icon: Award,
      title: dict.craftStrip.item1Title,
      desc: dict.craftStrip.item1Desc,
    },
    {
      Icon: ShieldCheck,
      title: dict.craftStrip.item2Title,
      desc: dict.craftStrip.item2Desc,
    },
    {
      Icon: Truck,
      title: dict.craftStrip.item3Title,
      desc: dict.craftStrip.item3Desc,
    },
    {
      Icon: RefreshCw,
      title: dict.craftStrip.item4Title,
      desc: dict.craftStrip.item4Desc,
    },
  ];

  return (
    <section className="py-12 md:py-20 px-5 md:px-10 lg:px-14">
      <div className="max-w-[1440px] mx-auto rounded-3xl bg-[#F2EFE9] border border-[#E6E2DA] p-7 sm:p-10 lg:p-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {items.map(({ Icon, title, desc }) => (
            <div key={title} className="space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#FAF9F6] border border-[#E6E2DA] text-[#9A5B2C] flex items-center justify-center">
                <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-medium text-[#181816]">
                {title}
              </h3>
              <p className="text-[14px] leading-relaxed text-[#57534E]">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
