export default function Logo({ size = 32, withText = true }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="dc-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6366f1" />
            <stop offset="1" stopColor="#4338ca" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#dc-g)" />
        <rect x="14" y="16" width="10" height="32" rx="3" fill="#fff" />
        <rect x="27" y="16" width="10" height="20" rx="3" fill="#fff" opacity=".85" />
        <rect x="40" y="16" width="10" height="26" rx="3" fill="#fff" opacity=".7" />
      </svg>
      {withText && <span className="text-lg font-semibold tracking-tight">DevCollab</span>}
    </span>
  );
}
