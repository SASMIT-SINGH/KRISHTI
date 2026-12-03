import React from 'react';

/**
 * Faithful, transparent-background vector recreation of the Krishti logo:
 * Cream eye silhouette housing a deep forest green iris with terraced crop
 * fields, a rising two-leaf sprout, and the lowercase "krishti" wordmark
 * with a leaf-dotted "i".
 */
export function KrishtiMark({ className = 'w-10 h-7' }) {
  return (
    <svg
      viewBox="0 0 120 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Upper eyelid arc */}
      <path
        d="M12 31C28 11 45 4 60 4C75 4 92 11 108 31C93 17 77 10 60 10C43 10 27 17 12 31Z"
        fill="#F7F2E2"
      />
      {/* Main eye sclera silhouette */}
      <path
        d="M8 38C25 18 42 12 60 12C78 12 95 18 112 38C95 58 78 66 60 66C42 66 25 58 8 38Z"
        fill="#F7F2E2"
      />
      {/* Deep green iris */}
      <circle cx="60" cy="39" r="24" fill="#0B2B1A" />
      {/* Top-left eye glint */}
      <ellipse
        cx="49"
        cy="27"
        rx="4.2"
        ry="3.2"
        transform="rotate(-28 49 27)"
        fill="#F7F2E2"
      />

      {/* Rising sprout stem */}
      <path
        d="M60 47V34"
        stroke="#86C232"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Left smaller leaf */}
      <path
        d="M60 36C55 36 50.5 32.5 50 28C54.5 27.5 58.5 30.5 60 36Z"
        fill="#9AD13B"
      />
      {/* Right larger leaf */}
      <path
        d="M60 35C60.5 27.5 66 22 72.5 21.5C72.5 28 67.5 34 60 35Z"
        fill="#82C02E"
      />

      {/* Terraced crop hills clipped inside iris */}
      <mask
        id="irisMask"
        style={{ maskType: 'alpha' }}
        maskUnits="userSpaceOnUse"
        x="36"
        y="15"
        width="48"
        height="48"
      >
        <circle cx="60" cy="39" r="24" fill="#ffffff" />
      </mask>
      <g mask="url(#irisMask)">
        {/* Left rolling field ridges */}
        <path
          d="M34 45C44 43 52 46 60 53L54 64L32 62Z"
          fill="#98CF38"
        />
        <path
          d="M34 49C43 48 50 51 56 59L49 65L32 63Z"
          fill="#6BA82B"
        />
        <path
          d="M34 54C41 54 47 57 51 64L33 65Z"
          fill="#4A8522"
        />
        {/* Right rolling field ridges */}
        <path
          d="M86 44C75 43 66 47 58 56L66 65L88 62Z"
          fill="#A6D942"
        />
        <path
          d="M86 49C76 49 68 53 62 61L71 65L88 63Z"
          fill="#6CA92B"
        />
        <path
          d="M86 55C78 55 72 58 68 64L87 65Z"
          fill="#488222"
        />
      </g>
    </svg>
  );
}

export function KrishtiLogoLockup({ className = 'w-44' }) {
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <KrishtiMark className="w-28 h-[72px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)]" />
      <div className="mt-1 flex items-baseline justify-center tracking-tight text-[32px] font-extrabold leading-none text-[#F7F2E2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]">
        <span>krisht</span>
        {/* Custom leaf-dotted lowercase 'i' aligned on exact text baseline */}
        <span className="relative inline-block ml-[1px]">
          <span>ı</span>
          <svg
            viewBox="0 0 18 16"
            className="w-4 h-3.5 absolute -top-2.5 left-1/2 -translate-x-[38%] pointer-events-none"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 13C3 6.5 8 2 15 1.5C15 8 10 13.5 3 13Z"
              fill="#8BC935"
            />
            <path
              d="M4.5 11.5C7 9 10 6.5 13 4"
              stroke="#0B2B1A"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </div>
    </div>
  );
}
