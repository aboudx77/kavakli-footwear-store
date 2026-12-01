"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface ProductAccordionItem {
  id: string;
  title: string;
  content: string;
}

interface ProductAccordionProps {
  items: readonly ProductAccordionItem[];
  defaultOpenId?: string;
}

export function ProductAccordion({ items, defaultOpenId }: ProductAccordionProps) {
  const [openIds, setOpenIds] = useState<string[]>(() =>
    defaultOpenId ? [defaultOpenId] : [],
  );

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="border-t border-[#1A1918]/15">
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const panelId = `pdp-accordion-panel-${item.id}`;
        const triggerId = `pdp-accordion-trigger-${item.id}`;

        return (
          <div key={item.id} className="border-b border-[#1A1918]/15">
            <button
              id={triggerId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggleItem(item.id)}
              className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-[#1A1918] transition-colors hover:text-[#9A5B2C] cursor-pointer"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#1A1918]/70 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : "rotate-0"
                }`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </button>

            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className="accordion-panel"
              data-open={isOpen ? "true" : "false"}
            >
              <div>
                <p className="pb-5 text-sm leading-relaxed text-[#1A1918]/75 whitespace-pre-line">
                  {item.content}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
