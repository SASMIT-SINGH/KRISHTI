import React from 'react';
import { PhoneCall, MapPin, X } from 'lucide-react';

export function KvkModal({ isOpen, onClose, t, helpline = '1800-180-1551' }) {
  if (!isOpen) return null;
  const activeHelpline = helpline || '1800-180-1551';
  const telHref = `tel:${activeHelpline.replace(/[^0-9+]/g, '')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E15]/60 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kvk-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] p-5 shadow-[0_24px_48px_-12px_rgba(7,25,17,0.55)] border border-white/90"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#256346] to-[#194631] text-white shadow-[0_4px_10px_rgba(22,66,46,0.35),inset_0_1px_1px_rgba(255,255,255,0.25)]">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="kvk-modal-title"
                className="text-base font-bold text-stone-900 leading-snug"
              >
                {t.kvkModalTitle}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-stone-600">
          {t.kvkModalSubtitle}
        </p>

        <div className="mt-4 rounded-2xl bg-gradient-to-b from-[#EAF2EC] to-[#DFE9E2] p-4 border border-[#266847]/15 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#266847]">
            {t.kisanCallCentre}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#1C2826]">
            {activeHelpline}
          </p>
          <p className="mt-1 text-[11px] text-stone-600">{t.kisanHours}</p>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#5D5340] bg-stone-200/55 border border-stone-300/50 rounded-xl p-3">
          {t.kvkTip}
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <a
            href={telHref}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] hover:from-[#B1296B] hover:to-[#911F56] py-3 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(145,31,86,0.5),inset_0_1px_1px_rgba(255,255,255,0.28)] active:translate-y-[1px] transition-all"
          >
            <PhoneCall className="h-4 w-4" />
            {t.callHelplineNumber ? t.callHelplineNumber(activeHelpline) : t.callHelpline}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full bg-gradient-to-b from-white to-[#EFECE3] border border-stone-300/90 py-2.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-100 transition-all"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
