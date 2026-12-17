/** Hero illustration: the chapter's central bridge, particles ⇄ moles ⇄ grams. */
export function HeroArt() {
  const hexR = 26;
  const hex = (cx: number, cy: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${cx + Math.cos(a) * hexR},${cy + Math.sin(a) * hexR}`;
    }).join(' ');
  return (
    <svg className="hero-art" viewBox="0 0 480 300" role="img" aria-label="Particles, moles and grams connected: divide by 6.022 × 10²³ to go from particles to moles, multiply by the molar mass to go from moles to grams.">
      <defs>
        <linearGradient id="hg" x1="0" x2="1">
          <stop offset="0" stopColor="var(--q-particles)" />
          <stop offset="0.5" stopColor="var(--q-moles)" />
          <stop offset="1" stopColor="var(--q-mass)" />
        </linearGradient>
        <marker id="hh-m" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--q-moles)" />
        </marker>
        <marker id="hh-g" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--q-mass)" />
        </marker>
        <marker id="hh-p" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--q-particles)" opacity="0.5" />
        </marker>
      </defs>
      <rect x="6" y="6" width="468" height="288" rx="22" fill="var(--stage)" stroke="var(--stage-line)" />
      {/* particles → moles → grams, each arrow ending at the edge of its target */}
      <path d="M110 118 Q 158 70 198 116" fill="none" stroke="var(--q-moles)" strokeWidth="4.5" strokeLinecap="round" className="hero-flow" markerEnd="url(#hh-m)" />
      <path d="M282 116 Q 322 70 362 118" fill="none" stroke="var(--q-mass)" strokeWidth="4.5" strokeLinecap="round" className="hero-flow" markerEnd="url(#hh-g)" />
      {/* the way back, under the hub */}
      <path d="M380 180 C 330 262, 150 262, 100 180" fill="none" stroke="url(#hg)" strokeWidth="4" strokeLinecap="round" opacity="0.45" markerEnd="url(#hh-p)" />
      {/* particles */}
      <g>
        {Array.from({ length: 9 }, (_, i) => (
          <polygon key={i} points={hex(56 + (i % 3) * 26, 128 + Math.floor(i / 3) * 24)} transform={`scale(0.42) translate(${56 + (i % 3) * 26} ${128 + Math.floor(i / 3) * 24})`} fill="none" stroke="var(--q-particles)" strokeWidth="5" />
        ))}
        <text x="80" y="214" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--q-particles)">particles</text>
        <text x="80" y="234" textAnchor="middle" fontSize="12" fill="var(--ink2)">molecules, atoms, ions</text>
      </g>
      {/* moles */}
      <g>
        <circle cx="240" cy="150" r="46" fill="var(--q-moles)" opacity="0.14" />
        <circle cx="240" cy="150" r="46" fill="none" stroke="var(--q-moles)" strokeWidth="3" />
        <text x="240" y="146" textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--q-moles)">mol</text>
        <text x="240" y="168" textAnchor="middle" fontSize="11" fill="var(--ink2)">the hub</text>
      </g>
      {/* grams */}
      <g>
        <rect x="362" y="126" width="76" height="34" rx="6" fill="var(--q-mass)" opacity="0.18" stroke="var(--q-mass)" strokeWidth="3" />
        <rect x="378" y="160" width="44" height="12" rx="3" fill="var(--q-mass)" />
        <text x="400" y="149" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--q-mass)">180 g</text>
        <text x="400" y="214" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--q-mass)">grams</text>
        <text x="400" y="234" textAnchor="middle" fontSize="12" fill="var(--ink2)">what a balance reads</text>
      </g>
      <text x="154" y="68" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">÷ 6.022 × 10²³</text>
      <text x="322" y="68" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">× 180 g/mol</text>
      <text x="240" y="276" textAnchor="middle" fontSize="13" fill="var(--ink2)">the way back: ÷ molar mass, then × 6.022 × 10²³</text>
    </svg>
  );
}
