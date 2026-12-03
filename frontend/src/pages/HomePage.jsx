import React from 'react';
import {
  Camera,
  ChevronRight,
  CloudSun,
  History,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { KrishtiLogoLockup } from '../components/KrishtiLogo';

export function HomePage({
  t,
  lang = 'en',
  history,
  onStartScan,
  onOpenSample,
  onSelectHistoryItem,
}) {
  return (
    <div className="space-y-4">
      {/* Hero Banner with Krishti Eye-Sprout Logo */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-b from-[#1A4B34] to-[#113322] border border-white/15 p-5 text-center shadow-[0_16px_32px_-10px_rgba(5,18,12,0.55),inset_0_1px_1px_rgba(255,255,255,0.18)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-36 w-56 rounded-full bg-[#68B949]/20 blur-2xl"
        />

        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-emerald-100 backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#9AD13B]" />
          {t.home.badge}
        </span>

        <div className="relative mt-3 flex justify-center">
          <KrishtiLogoLockup />
        </div>

        <h2 className="relative mt-3 text-lg font-bold text-white">
          {t.home.greeting}
        </h2>
        <p className="relative mt-1 text-xs leading-relaxed text-emerald-100/85 max-w-[280px] mx-auto">
          {t.home.heroSubtitle}
        </p>

        <div className="relative mt-4 space-y-2">
          <button
            type="button"
            onClick={onStartScan}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] hover:from-[#B1296B] hover:to-[#911F56] active:translate-y-[1px] py-3 text-sm font-bold text-white shadow-[0_10px_24px_-4px_rgba(145,31,86,0.55),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-[#B83272]/40 transition-all"
          >
            <Camera className="h-4 w-4" />
            {t.home.scanNowCta}
          </button>

          <button
            type="button"
            onClick={onOpenSample}
            className="w-full rounded-full bg-white/10 hover:bg-white/15 border border-white/15 py-2 text-xs font-semibold text-white/90 transition-colors"
          >
            {t.home.trySampleCta}
          </button>
        </div>
      </section>

      {/* Field Advisory Card */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-b from-amber-100 to-amber-200/70 border border-amber-300/60 text-amber-800 shadow-sm">
              <CloudSun className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold text-stone-900">
              {t.home.advisoryTitle}
            </h3>
          </div>
          <span className="rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
            {t.home.advisoryTag}
          </span>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-stone-700">
          {t.home.advisoryBody}
        </p>
      </section>

      {/* Recent Scans Card */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
        <div className="flex items-center gap-2 mb-3">
          <History className="h-4 w-4 text-[#266847]" />
          <h3 className="text-sm font-bold text-stone-900">
            {t.home.recentTitle}
          </h3>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-stone-600">{t.home.recentEmpty}</p>
        ) : (
          <div className="space-y-2">
            {history.map((entry) => {
              const topDisease = entry.predictions?.[0];
              const diseaseTitle =
                lang === 'hi'
                  ? topDisease?.name_hi ||
                    topDisease?.name_en ||
                    t.diseases[topDisease?.id] ||
                    ''
                  : topDisease?.name_en ||
                    t.diseases[topDisease?.id] ||
                    '';
              const cropLabel = entry.cropDetected
                ? lang === 'hi'
                  ? entry.cropDetected.hi
                  : entry.cropDetected.en
                : '';
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectHistoryItem(entry)}
                  className="w-full flex items-center justify-between gap-3 rounded-2xl bg-white/80 hover:bg-white border border-stone-200/90 p-2.5 shadow-sm transition-all text-left group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={entry.photos[0]?.url}
                      alt=""
                      className="h-11 w-11 rounded-xl object-cover shrink-0 ring-1 ring-black/10"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {entry.status === 'inconclusive'
                          ? t.inconclusiveTitle
                          : diseaseTitle}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                        {cropLabel ? `${cropLabel} • ` : ''}
                        {entry.status === 'inconclusive'
                          ? t.symptomPromptTitle
                          : `${topDisease?.confidence ?? 0}% ${t.confidence}`}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E7EFE9] px-2.5 py-1 text-[11px] font-bold text-[#1E513B] shrink-0 group-hover:bg-[#266847] group-hover:text-white transition-colors">
                    {t.home.viewResult}
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <hr className="my-3.5 border-stone-300/60" />

        <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 mb-2">
          {t.home.cropsTitle}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {t.home.crops.map((crop) => (
            <span
              key={crop}
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-white to-[#EFECE3] border border-stone-300/80 px-2.5 py-1 text-[11px] font-semibold text-stone-700 shadow-sm"
            >
              <Sprout className="h-3 w-3 text-[#266847]" />
              {crop}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
