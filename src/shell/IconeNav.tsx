// Icone della barra in basso: piene e arrotondate (stile Material 3), leggibili anche piccole.
import type { Schermata } from './nav';

export function IconaNav({ id, attiva }: { id: Schermata; attiva: boolean }) {
  const s = { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const;
  switch (id) {
    case 'fiore':
      return (
        <svg {...s}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="12" cy="6.2" rx="2.6" ry="3.6" transform={`rotate(${a} 12 10)`} opacity={attiva ? 1 : 0.9} />)}
          <circle cx="12" cy="10" r="2.4" fill={attiva ? '#E0B54A' : 'currentColor'} />
          <path d="M12 13.5v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'rete':
      return (
        <svg {...s}>
          <circle cx="9" cy="8" r="3.4" /><path d="M2.5 19.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6v.5h-13z" />
          <circle cx="17" cy="9" r="2.7" opacity=".8" /><path d="M16.2 13.6c3.2-.4 5.6 1.8 5.6 5v1.4h-4.6c0-2.6-.3-4.6-1-6.4z" opacity=".8" />
        </svg>
      );
    case 'giardino':
      return (
        <svg {...s}>
          <path d="M7 21v-7M17 21v-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 14c-3 0-4.5-2-4.5-4.5C5.5 9.5 7 11.5 7 14zm0 0c3 0 4.5-2 4.5-4.5C8.5 9.5 7 11.5 7 14z" />
          <path d="M17 12c-3.2 0-5-2.3-5-5.2 3.2 0 5 2.3 5 5.2zm0 0c3.2 0 5-2.3 5-5.2-3.2 0-5 2.3-5 5.2z" />
          <rect x="2" y="20" width="20" height="2" rx="1" />
        </svg>
      );
    case 'quartiere':
      return (
        <svg {...s}>
          <path d="M2 21V11.5l6-4.5 6 4.5V21H10v-5H6v5z" /><path d="M15 21V8.5l3.5-2.6L22 8.5V21z" opacity=".8" />
        </svg>
      );
    case 'terapia':
      return (
        <svg {...s}>
          <g transform="rotate(-45 12 12)">
            <rect x="3" y="8" width="18" height="8" rx="4" opacity=".55" />
            <path d="M7 8h5v8H7a4 4 0 0 1 0-8z" />
          </g>
        </svg>
      );
    case 'avvisi':
      return (
        <svg {...s}>
          <path d="M12 3a6 6 0 0 0-6 6v4.2L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 13.2V9a6 6 0 0 0-6-6z" />
          <path d="M9.5 19a2.5 2.5 0 0 0 5 0z" />
        </svg>
      );
    default:
      return null;
  }
}
