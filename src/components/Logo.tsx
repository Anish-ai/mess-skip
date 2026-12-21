/**
 * Mess-Skip mark: the steel compartment tray every hostel mess uses, with one
 * compartment filled in: the meal you swapped for something better.
 */
export function LogoMark({ size = 36, tone = 'brand' }: { size?: number; tone?: 'brand' | 'white' }) {
  const bg = tone === 'brand' ? '#fc8019' : '#ffffff';
  const fg = tone === 'brand' ? '#ffffff' : '#fc8019';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill={bg} />
      <rect x="7.5" y="9.5" width="25" height="21" rx="4" fill="none" stroke={fg} strokeWidth="2.4"/>
      <path d="M7.5 18.5h25M15.8 9.5v9M24.2 9.5v9" stroke={fg} strokeWidth="2.2"/>
      <rect x="25.6" y="11" width="5.4" height="6.2" rx="1.2" fill={fg}/>
      <path d="M12 25h9" stroke={fg} strokeWidth="2.2" strokeLinecap="round"/>
    </svg>
  );
}

export function Logo({ sub }: { sub?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-display text-[17px] font-bold tracking-tight">Mess-Skip</span>
        {sub && <span className="block text-[11px] font-semibold text-muted">{sub}</span>}
      </span>
    </span>
  );
}
