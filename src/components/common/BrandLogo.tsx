interface BrandLogoProps {
  compact?: boolean;
  onClick?: () => void;
}

export function BrandLogo({ compact = false, onClick }: BrandLogoProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="rajshahiLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4338CA" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#rajshahiLogoGrad)" />
        <path
          d="M32 13L43 32L35 45H29L21 32L32 13Z"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="29" r="3.5" fill="#FFFFFF" />
        <path d="M32 32.5V45" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M24 49H40" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-base sm:text-lg whitespace-nowrap">
        {compact ? 'Rajshahi AI Content Writer' : 'Rajshahi AI 3rd Batch Content Writer'}
      </span>
    </button>
  );
}
