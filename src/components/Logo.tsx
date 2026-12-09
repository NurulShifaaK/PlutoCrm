export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="9" fill="#1E6BFF" />
      <ellipse cx="16" cy="16" rx="15" ry="5.2" fill="none" stroke="#111318" strokeWidth="2.4" transform="rotate(-22 16 16)" />
      <circle cx="12.5" cy="12.5" r="2.4" fill="#fff" opacity=".85" />
    </svg>
  );
}
