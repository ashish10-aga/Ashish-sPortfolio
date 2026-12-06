/** Poster art per project: a palette and a motif drawn in SVG, so every card has its own picture without stock images. */
export const ART: Record<string, { bg: string; ink: string; accent: string; motif: string; label: string }> = {
  'the-house': { bg: '#1B0E12', ink: '#F4E7D3', accent: '#E5484D', motif: 'chip', label: 'THE HOUSE' },
  portfolio: { bg: '#121212', ink: '#F2EFE9', accent: '#FF5B2E', motif: 'cursor', label: 'AGENTSH' },
  'career-path-prediction': { bg: '#0F1A2B', ink: '#E7EEF9', accent: '#8FB3FF', motif: 'orb', label: 'CAREER ML' },
  pixelpeek: { bg: '#1C1530', ink: '#F1ECFF', accent: '#B794FF', motif: 'pixels', label: 'PIXELPEEK' },
  'huffman-compression': { bg: '#102217', ink: '#E6F5EA', accent: '#5BD38A', motif: 'tree', label: 'HUFFMAN' },
  'airline-management': { bg: '#0E2025', ink: '#E2F4F7', accent: '#4FC3D9', motif: 'plane', label: 'AIRLINE DB' },
  'vibe-commerce': { bg: '#2A1A0C', ink: '#FFF1DE', accent: '#FFB547', motif: 'bag', label: 'VIBE' },
  'pdf-ai-scoper': { bg: '#24120F', ink: '#FCEAE4', accent: '#FF7A59', motif: 'doc', label: 'PDF · AI' },
};

function Motif({ m, c, ink }: { m: string; c: string; ink: string }) {
  switch (m) {
    case 'chip': return <g><circle cx="100" cy="100" r="58" fill={c} /><circle cx="100" cy="100" r="58" fill="none" stroke={ink} strokeWidth="10" strokeDasharray="18 18" /><circle cx="100" cy="100" r="34" fill="none" stroke={ink} strokeWidth="3" /><text x="100" y="112" textAnchor="middle" fontSize="34" fill={ink} fontWeight="700">♠</text></g>;
    case 'cursor': return <g><path d="M70 50 L70 150 L95 126 L112 162 L128 154 L111 119 L144 119 Z" fill={c} stroke={ink} strokeWidth="4" strokeLinejoin="round" /><circle cx="150" cy="60" r="10" fill="none" stroke={ink} strokeWidth="3" /></g>;
    case 'orb': return <g><circle cx="100" cy="96" r="52" fill={c} opacity=".25" /><circle cx="100" cy="96" r="52" fill="none" stroke={c} strokeWidth="3" /><circle cx="84" cy="80" r="12" fill={ink} opacity=".7" /><path d="M64 152 H136 L126 166 H74 Z" fill={ink} /></g>;
    case 'pixels': return <g>{Array.from({ length: 36 }, (_, i) => <rect key={i} x={52 + (i % 6) * 16} y={52 + Math.floor(i / 6) * 16} width="14" height="14" fill={c} opacity={0.25 + ((i * 37) % 10) / 13} />)}</g>;
    case 'tree': return <g stroke={c} strokeWidth="4" fill="none"><path d="M100 46 L64 96 M100 46 L136 96 M64 96 L46 146 M64 96 L82 146 M136 96 L154 146" /><g fill={ink} stroke="none">{[[100, 46], [64, 96], [136, 96], [46, 146], [82, 146], [154, 146]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9" />)}</g></g>;
    case 'plane': return <g><path d="M40 112 L160 76 L168 88 L118 108 L104 150 L92 152 L96 116 L58 128 L50 142 L42 142 Z" fill={c} /><path d="M30 160 Q100 120 170 160" stroke={ink} strokeWidth="2" strokeDasharray="6 8" fill="none" /></g>;
    case 'bag': return <g><path d="M58 76 H142 L150 160 H50 Z" fill={c} /><path d="M78 76 Q78 46 100 46 Q122 46 122 76" fill="none" stroke={ink} strokeWidth="6" /></g>;
    default: return <g><rect x="62" y="40" width="76" height="110" rx="6" fill={ink} /><path d="M118 40 V62 H138" fill={c} /><g stroke={c} strokeWidth="5">{[78, 94, 110, 126].map((y) => <line key={y} x1="74" x2="126" y1={y} y2={y} />)}</g></g>;
  }
}

export function Poster({ id, className }: { id: string; className?: string }) {
  const a = ART[id] ?? ART.portfolio;
  return (
    <svg className={className} viewBox="0 0 200 200" role="img" aria-label={`${a.label} artwork`} preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="200" fill={a.bg} />
      <circle cx="160" cy="30" r="70" fill={a.accent} opacity=".12" />
      <Motif m={a.motif} c={a.accent} ink={a.ink} />
      <text x="14" y="188" fontSize="11" letterSpacing="2" fill={a.ink} opacity=".75" fontFamily="JetBrains Mono Variable, monospace">{a.label}</text>
    </svg>
  );
}
