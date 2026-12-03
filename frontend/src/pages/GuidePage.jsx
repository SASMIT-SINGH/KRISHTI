import React, { useState } from 'react';
import { BookOpen, Camera, Search, ShieldCheck } from 'lucide-react';

export function GuidePage({ t, onStartScan }) {
  const [query, setQuery] = useState('');

  const filtered = t.guide.items.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.crop.toLowerCase().includes(q) ||
      item.symptom.toLowerCase().includes(q) ||
      item.care.toLowerCase().includes(q)
    );
  });

  const severityBadgeClass = (id) => {
    if (id === 'healthy') {
      return 'bg-[#E3EFE6] text-[#1E513B] border-[#266847]/20';
    }
    if (id === 'late_blight') {
      return 'bg-rose-50 text-[#911F56] border-[#911F56]/20';
    }
    return 'bg-amber-50 text-amber-800 border-amber-300/60';
  };

  return (
    <div className="space-y-3.5">
      {/* Header & Search Card */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#256346] to-[#1A4732] text-white shadow-sm">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">
              {t.guide.title}
            </h2>
            <p className="text-[11px] text-stone-600">{t.guide.subtitle}</p>
          </div>
        </div>

        <div className="relative mt-3.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.guide.searchPlaceholder}
            className="w-full rounded-xl bg-white border border-stone-300/90 pl-9 pr-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] focus:outline-none focus:ring-2 focus:ring-[#266847]/40"
          />
        </div>
      </section>

      {/* Disease Cards */}
      {filtered.length === 0 ? (
        <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 p-6 text-center shadow-md">
          <p className="text-xs font-medium text-stone-600">
            {t.guide.noMatches}
          </p>
        </section>
      ) : (
        filtered.map((item) => (
          <section
            key={item.id}
            className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  {item.name}
                </h3>
                <p className="text-[11px] font-medium text-stone-500">
                  {item.crop}
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${severityBadgeClass(
                  item.id
                )}`}
              >
                {item.severity}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="rounded-xl bg-white/75 border border-stone-200/80 p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-stone-500">
                  {t.guide.symptomsLabel}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-stone-700">
                  {item.symptom}
                </p>
              </div>

              <div className="rounded-xl bg-[#EAF2EC]/85 border border-[#266847]/15 p-2.5">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#266847]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.guide.careLabel}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-stone-800">
                  {item.care}
                </p>
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onStartScan}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-white to-[#EFECE3] border border-stone-300/90 px-3.5 py-1 text-xs font-semibold text-stone-700 shadow-sm hover:shadow active:translate-y-[0.5px] transition-all"
              >
                <Camera className="h-3.5 w-3.5 text-[#911F56]" />
                {t.guide.scanSimilar}
              </button>
            </div>
          </section>
        ))
      )}
    </div>
  );
}
