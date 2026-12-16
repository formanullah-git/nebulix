export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="nb-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset=".35" stopColor="#ffb35c" />
          <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="20" fill="url(#nb-sun)" />
      <ellipse cx="32" cy="32" rx="28" ry="8.5" fill="none" stroke="#8fb8ff" strokeWidth="2" transform="rotate(-24 32 32)" opacity=".9" />
      <circle cx="56" cy="22" r="2.6" fill="#cfe0ff" />
    </svg>
  );
}
