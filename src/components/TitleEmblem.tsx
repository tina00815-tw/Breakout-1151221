import React from 'react';

export const TitleEmblem: React.FC = () => {
  return (
    <div className="flex flex-col items-center select-none">
      {/* Custom geometric ceramic-and-brass crest emblem */}
      <svg
        width="108"
        height="58"
        viewBox="0 0 108 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-3"
      >
        {/* Outer architectural brass bracket */}
        <path
          d="M14 14L26 4H82L94 14"
          stroke="#C9A465"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Three beveled glazed ceramic bricks in crest formation */}
        <rect x="18" y="18" width="22" height="11" rx="2.5" fill="#D95D48" stroke="#121826" strokeWidth="1.5" />
        <rect x="20" y="19.5" width="18" height="2.2" rx="1" fill="#F08975" />

        <rect x="43" y="14" width="22" height="11" rx="2.5" fill="#DDA032" stroke="#121826" strokeWidth="1.5" />
        <rect x="45" y="15.5" width="18" height="2.2" rx="1" fill="#F4C96B" />

        <rect x="68" y="18" width="22" height="11" rx="2.5" fill="#2D9C74" stroke="#121826" strokeWidth="1.5" />
        <rect x="70" y="19.5" width="18" height="2.2" rx="1" fill="#62C9A2" />

        {/* Trajectory arc & ivory ball */}
        <path
          d="M36 48C44 39 50 36 54 33"
          stroke="#E5C687"
          strokeWidth="1.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <circle cx="54" cy="34" r="5" fill="#F5F0E6" stroke="#121826" strokeWidth="1.6" />
        <circle cx="52.5" cy="32.5" r="1.4" fill="#FFFFFF" />

        {/* Bottom striker bar */}
        <rect x="28" y="47" width="52" height="6.5" rx="3.25" fill="#C9A465" stroke="#121826" strokeWidth="1.4" />
        <rect x="44" y="48.5" width="20" height="3.5" rx="1.75" fill="#F5F0E6" />
      </svg>

      {/* Display wordmark */}
      <h1 className="font-display text-4xl sm:text-5xl font-black tracking-[0.14em] text-[#F5F0E6] hud-stroke text-center">
        琉璃破磚
      </h1>
      <p className="mt-1.5 text-xs sm:text-sm tracking-[0.26em] text-[#C9A465] font-medium">
        KILN BREAKER · 五境釉陣
      </p>
    </div>
  );
};

export const VitalityGem: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    {/* Dark outer silhouette */}
    <path
      d="M12 21.2L4.2 13.8C2.1 11.7 2.1 8.1 4.4 6C6.4 4.1 9.5 4.4 11.4 6.5L12 7.2L12.6 6.5C14.5 4.4 17.6 4.1 19.6 6C21.9 8.1 21.9 11.7 19.8 13.8L12 21.2Z"
      fill={filled ? '#D95D48' : '#131C2E'}
      stroke={filled ? '#0A0F1A' : '#3C4A63'}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {filled ? (
      <>
        <path
          d="M6.4 8.2C7.4 7.1 9.1 7.1 10.2 8.2"
          stroke="#F7B3A3"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M12 18.2L6.2 12.7"
          stroke="#9B3828"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.65"
        />
      </>
    ) : (
      <path
        d="M8.5 11.5H15.5"
        stroke="#273247"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const SoundIcon: React.FC<{ muted: boolean }> = ({ muted }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M11 5L6.5 9H3.5V15H6.5L11 19V5Z"
      fill={muted ? 'none' : '#E5C687'}
      stroke="#E5C687"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M16 9L21 15M21 9L16 15" stroke="#D95D48" strokeWidth="2" strokeLinecap="round" />
    ) : (
      <>
        <path d="M15.5 8.8C16.7 10 16.7 14 15.5 15.2" stroke="#F5F0E6" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M18.6 6.2C21.1 8.7 21.1 15.3 18.6 17.8" stroke="#C9A465" strokeWidth="1.8" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export const PauseIcon: React.FC<{ paused: boolean }> = ({ paused }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {paused ? (
      <path d="M8 5.5L19 12L8 18.5V5.5Z" fill="#E5C687" stroke="#0B111E" strokeWidth="1.2" strokeLinejoin="round" />
    ) : (
      <>
        <rect x="6.5" y="5" width="4" height="14" rx="1" fill="#E5C687" />
        <rect x="13.5" y="5" width="4" height="14" rx="1" fill="#E5C687" />
      </>
    )}
  </svg>
);

export const RestartIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4.5 12A7.5 7.5 0 1 1 7.2 17.8"
      stroke="#E5C687"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path d="M4.5 6.5V12H10" stroke="#F5F0E6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
