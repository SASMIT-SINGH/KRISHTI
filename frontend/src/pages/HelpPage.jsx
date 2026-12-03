import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  HelpCircle,
  MapPin,
  PhoneCall,
  Sun,
} from 'lucide-react';

export function HelpPage({ t, helpline = '1800-180-1551' }) {
  const [openFaq, setOpenFaq] = useState(0);
  const activeHelpline = helpline || '1800-180-1551';
  const telHref = `tel:${activeHelpline.replace(/[^0-9+]/g, '')}`;

  return (
    <div className="space-y-3.5">
      {/* Kisan Call Centre & KVK Card */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#256346] to-[#194631] text-white shadow-sm">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">
              {t.help.title}
            </h2>
            <p className="text-[11px] text-stone-600">{t.help.subtitle}</p>
          </div>
        </div>

        <div className="mt-3.5 rounded-2xl bg-gradient-to-b from-[#EAF2EC] to-[#DFE9E2] p-3.5 border border-[#266847]/15 shadow-inner">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#266847]">
            {t.kisanCallCentre}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#1C2826]">
            {activeHelpline}
          </p>
          <p className="mt-0.5 text-[11px] text-stone-600">{t.kisanHours}</p>
        </div>

        <a
          href={telHref}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] hover:from-[#B1296B] hover:to-[#911F56] py-3 text-sm font-bold text-white shadow-[0_10px_24px_-4px_rgba(145,31,86,0.55),inset_0_1px_1px_rgba(255,255,255,0.3)] transition-all"
        >
          <PhoneCall className="h-4 w-4" />
          {t.callHelplineNumber ? t.callHelplineNumber(activeHelpline) : t.callHelpline}
        </a>
        <div className="mt-3 text-center">
          <a
            href="mailto:kristi.helpmail@gmail.com?subject=Crop%20Leaf%20Check&body=Please%20attach%20a%20clear%20photo%20of%20your%20crop%20leaf."
            className="text-sm underline text-green-700"
          >
            Low internet? Email a leaf photo to kristi.helpmail@gmail.com / कम इंटरनेट? पत्ती की फोटो ईमेल करें
          </a>
        </div>
      </section>

      {/* Photo Tips Card */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
        <h3 className="text-sm font-bold text-stone-900 mb-3">
          {t.help.photoTipsTitle}
        </h3>
        <div className="space-y-2.5">
          {t.help.photoTips.map((tip, idx) => (
            <div
              key={tip.title}
              className="flex items-start gap-2.5 rounded-2xl bg-white/75 border border-stone-200/80 p-2.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#F2EEE2] to-[#E2DCCB] text-[#5D5340] shadow-sm">
                {idx === 0 ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </span>
              <div>
                <p className="text-xs font-bold text-stone-900">{tip.title}</p>
                <p className="text-[11px] leading-relaxed text-stone-600 mt-0.5">
                  {tip.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
        <div className="flex items-center gap-2 mb-2.5">
          <HelpCircle className="h-4 w-4 text-[#266847]" />
          <h3 className="text-sm font-bold text-stone-900">{t.help.faqTitle}</h3>
        </div>
        <div className="space-y-2">
          {t.help.faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-white/80 border border-stone-200/85 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-2 p-3 text-left"
                >
                  <span className="text-xs font-bold text-stone-900">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-stone-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-3 pb-3 text-xs leading-relaxed text-stone-600">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
