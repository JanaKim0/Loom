/**
 * Значки инструментов. Каждый повторяет форму блока на карте —
 * чтобы значок в панели и блок на холсте читались как одно и то же.
 */
export function ToolIcon({ id }: { id: string }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 22 22',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };

  switch (id) {
    case 'cursor':
      return (
        <svg {...common}>
          <path d="M5 3 L5 17 L9 13.5 L11.5 18.5 L14 17.3 L11.6 12.5 L16.5 12 Z" />
        </svg>
      );

    case 'scene':
      return (
        <svg {...common}>
          <rect x="2.5" y="4" width="17" height="14" rx="2" />
          <path d="M2.5 8 H19.5" />
          <path d="M6.5 12.5 L9 15 L12.5 11 L15.5 15" />
        </svg>
      );

    case 'dialogue':
      return (
        <svg {...common}>
          <rect x="2.5" y="5.5" width="17" height="11" rx="2" />
          <path d="M6 9.5 H16" opacity="0.55" />
          <path d="M6 12.5 H12.5" opacity="0.55" />
        </svg>
      );

    case 'choice':
      return (
        <svg {...common}>
          <path d="M11 2.5 L19.5 11 L11 19.5 L2.5 11 Z" />
        </svg>
      );

    case 'condition':
      return (
        <svg {...common}>
          <path d="M6.5 3.5 H15.5 L19.5 11 L15.5 18.5 H6.5 L2.5 11 Z" />
        </svg>
      );

    case 'action':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="3.4" />
          <path d="M11 2.5 V5.4 M11 16.6 V19.5 M2.5 11 H5.4 M16.6 11 H19.5" />
          <path d="M5 5 L7 7 M15 15 L17 17 M17 5 L15 7 M7 15 L5 17" opacity="0.55" />
        </svg>
      );

    case 'ending':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="8" />
          <circle cx="11" cy="11" r="3.4" opacity="0.55" />
        </svg>
      );

    case 'note':
      return (
        <svg {...common}>
          <path d="M3.5 3.5 H13.5 L18.5 8.5 V18.5 H3.5 Z" />
          <path d="M13.5 3.5 V8.5 H18.5" />
          <path d="M7 12 H14" opacity="0.55" />
        </svg>
      );

    case 'connect':
      return (
        <svg {...common}>
          <circle cx="4.5" cy="11" r="2" />
          <path d="M6.5 11 H15" />
          <path d="M12.5 8 L15.5 11 L12.5 14" />
        </svg>
      );

    default:
      return null;
  }
}
