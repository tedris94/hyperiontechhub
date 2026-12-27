export function IdStudioMark({
  size = 32,
  className = '',
}: {
  size?: number
  className?: string
}) {
  const gid = `idstudio-mark-${size}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Hyperion ID Studio"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1A2BC2" />
          <stop offset="100%" stopColor="#4F6AFF" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <path
        d="M32 7.5 34.4 14l6.6 2.4-6.6 2.4L32 25.3l-2.4-6.5-6.6-2.4 6.6-2.4L32 7.5Z"
        fill="#C7D2FE"
      />
      <rect x="15" y="24" width="34" height="28" rx="5" fill="#FFFFFF" />
      <rect x="15" y="24" width="34" height="6" rx="5" fill="#0D0D52" />
      <rect x="15" y="27" width="34" height="3" fill="#0D0D52" />
      <circle cx="26.5" cy="38.5" r="5.2" fill="#1A2BC2" />
      <circle cx="26.5" cy="37.2" r="2.1" fill="#EEF2FF" />
      <path d="M22.4 43.2c.8-2.2 2.3-3.3 4.1-3.3s3.3 1.1 4.1 3.3" fill="#EEF2FF" />
      <rect x="34" y="34.5" width="11" height="2.2" rx="1.1" fill="#1A2BC2" />
      <rect x="34" y="38.4" width="8" height="1.8" rx="0.9" fill="#A5B4FC" />
      <rect x="34.2" y="42.2" width="10.2" height="6.4" rx="1.2" fill="#0D0D52" />
      <rect x="35.4" y="43.3" width="2.2" height="2.2" fill="#FFFFFF" />
      <rect x="38.2" y="43.3" width="2.2" height="2.2" fill="#FFFFFF" />
      <rect x="41" y="43.3" width="2.2" height="2.2" fill="#A5B4FC" />
      <rect x="35.4" y="46" width="2.2" height="1.6" fill="#A5B4FC" />
      <rect x="38.2" y="46" width="4.9" height="1.6" fill="#FFFFFF" />
    </svg>
  )
}

export default function IdStudioLogo({
  size = 32,
  light = false,
  subtitle = 'A Hyperion Tech Hub product',
  compact = false,
}: {
  size?: number
  light?: boolean
  subtitle?: string
  compact?: boolean
}) {
  return (
    <div className="flex items-center gap-2.5">
      <IdStudioMark size={size} />
      {!compact ? (
        <div>
          <div className={`font-display font-bold leading-none ${light ? 'text-white' : 'text-[#1B1C1E]'} ${size >= 36 ? 'text-lg' : 'text-base'}`}>
            Hyperion ID Studio
          </div>
          <div className={`mt-0.5 font-mono text-[9px] leading-none ${light ? 'text-white/45' : 'text-[#9CA3B0]'}`}>
            {subtitle}
          </div>
        </div>
      ) : null}
    </div>
  )
}
