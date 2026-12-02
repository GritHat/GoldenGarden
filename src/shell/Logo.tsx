// Marchio di GoldenGarden: un fiore a 5 petali (i 5 pilastri, stessa palette del fiore) e un filo d'oro sotto.
const PETALI = ['#8FAE7E', '#9FBFCF', '#E9B98B', '#D9825B', '#B4A1CF'];
export const PETALO_LOGO = 'M32 30 C 40 27, 39 14, 32 12 C 25 14, 24 27, 32 30 Z';

export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M8 52 C 20 42, 44 60, 56 46" fill="none" stroke="#F5B942" strokeWidth="4" strokeLinecap="round" />
      {PETALI.map((c, i) => <path key={c} d={PETALO_LOGO} fill={c} transform={`rotate(${i * 72} 32 30)`} />)}
      <circle cx="32" cy="30" r="7" fill="#E0B54A" />
      <circle cx="30" cy="28" r="1.3" fill="#A97F22" /><circle cx="34" cy="29" r="1.3" fill="#A97F22" /><circle cx="31.5" cy="32.5" r="1.3" fill="#A97F22" />
    </svg>
  );
}
