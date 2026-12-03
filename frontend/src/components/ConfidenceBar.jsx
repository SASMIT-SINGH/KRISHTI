import React from 'react';

export function ConfidenceBar({ label, confidence }) {
  const clamped = Math.max(0, Math.min(100, confidence));
  const isShortBar = clamped < 38;
  const isVeryLongBar = clamped >= 90;

  return (
    <div
      className="relative h-10 w-full rounded-xl bg-[#DDE5DF] shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)] border border-[#CED8D0]/70 overflow-hidden"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${label}: ${clamped}%`}
    >
      <div
        className="relative h-full rounded-xl bg-gradient-to-r from-[#1F593D] via-[#266847] to-[#2F7D56] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_2px_6px_rgba(20,60,40,0.25)] transition-all duration-500 ease-out"
        style={{ width: `${clamped}%` }}
      >
        <div className="absolute inset-x-0 top-0 h-[42%] rounded-t-xl bg-gradient-to-b from-white/15 to-transparent pointer-events-none" />
      </div>

      <div className="absolute inset-0 flex items-center justify-between px-3.5 pointer-events-none">
        <span
          className={`text-sm font-semibold truncate pr-2 transition-colors duration-300 ${
            isShortBar
              ? 'text-[#1C2826]'
              : 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]'
          }`}
        >
          {label}
        </span>
        <span
          className={`text-sm font-bold shrink-0 transition-colors duration-300 ${
            isVeryLongBar ? 'text-white' : 'text-[#1C2826]'
          }`}
        >
          {clamped}%
        </span>
      </div>
    </div>
  );
}
