/**
 * TEO AI logotipi: hujjat + o'sib boruvchi ustunlar (moliyaviy hisob) +
 * yulduzcha (AI). Animatsiyalar globals.css dagi .logo-* klasslarida.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f5c4f" />
          <stop offset="1" stopColor="#1fa38a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#logo-bg)" />
      {/* Hujjat */}
      <path
        d="M9 6.5h9.5l5 5V25a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1z"
        fill="#fff"
      />
      <path d="M18.5 6.5V10.5a1 1 0 0 0 1 1h4z" fill="#cfeae3" />
      {/* Matn chiziqlari */}
      <rect x="10.5" y="9.5" width="6" height="1.4" rx="0.7" fill="#cfeae3" />
      <rect x="10.5" y="12.3" width="4" height="1.4" rx="0.7" fill="#cfeae3" />
      {/* O'suvchi ustunlar */}
      <rect className="logo-bar logo-bar-1" x="10.5" y="19.5" width="2.6" height="4" rx="0.8" fill="#0f5c4f" />
      <rect className="logo-bar logo-bar-2" x="14.4" y="17" width="2.6" height="6.5" rx="0.8" fill="#16806c" />
      <rect className="logo-bar logo-bar-3" x="18.3" y="14" width="2.6" height="9.5" rx="0.8" fill="#1fa38a" />
      {/* AI yulduzchasi */}
      <path
        className="logo-spark"
        d="M25 1.8l1.15 3.55L29.7 6.5l-3.55 1.15L25 11.2l-1.15-3.55L20.3 6.5l3.55-1.15z"
        fill="#fcd34d"
        stroke="#fff"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="logo inline-flex items-center gap-2">
      <LogoMark />
      <span className="text-[1.05rem] font-bold tracking-tight">
        TEO
        <span className="logo-ai ml-1 rounded-md px-1.5 py-0.5 text-[0.8rem] font-bold text-white">
          AI
        </span>
      </span>
    </span>
  );
}
