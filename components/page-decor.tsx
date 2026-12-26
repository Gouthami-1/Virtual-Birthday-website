const COLORS = ['#f6a1c0', '#a9cbf2', '#ffd36b', '#b6dfae']

/** Edges only, so nothing covers the cake or the words. The bow and lights take their own space above the title. */
/** Three swags hanging from the top edge of the page. */
export function FairyLights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-14">
      <svg viewBox="0 0 300 56" preserveAspectRatio="none" className="h-full w-full">
        <path d="M0 0 Q50 84 100 0 Q150 84 200 0 Q250 84 300 0" fill="none" stroke="#3a3f63" strokeOpacity="0.6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: 18 }, (_, i) => {
        const t = ((i % 6) + 0.5) / 6
        return (
          <span key={i} className="glow-pulse absolute -ml-[5px] h-3.5 w-2.5 rounded-full"
            style={{ left: `${((i + 0.5) / 18) * 100}%`, top: 84 * t * (1 - t), background: COLORS[i % 4], boxShadow: `0 0 10px 3px ${COLORS[i % 4]}`, animationDelay: `${i * 0.2}s` }} />
        )
      })}
    </div>
  )
}

export function PageDecor({ extras }: { extras: string[] }) {
  const edge = (glyph: string, offset: number) =>
    Array.from({ length: 10 }, (_, i) => (
      <span key={glyph + i} aria-hidden className="pointer-events-none fixed text-lg"
        style={{ [i % 2 ? 'right' : 'left']: 4 + ((i + offset) % 3) * 5, top: `${12 + i * 8.5 + offset}%`, color: COLORS[i % 4], rotate: `${i * 40}deg` }}>
        {glyph}
      </span>
    ))
  return (
    <>
      {extras.includes('bow') && (
        <svg aria-hidden viewBox="0 0 120 70" className="mb-3 w-32" fill="#f6a1c0" stroke="#3a3f63" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M55 30L35 68l14-6 6 8 9-38zM65 30l20 38-14-6-6 8-9-38z" />
          <path d="M60 28C40 0 8 0 10 22s30 20 50 6c20 14 48 16 50-6S80 0 60 28z" />
          <rect x="50" y="18" width="20" height="20" rx="7" />
        </svg>
      )}
      {extras.includes('confetti') && edge('▮', 0)}
      {extras.includes('hearts') && edge('♥', 3)}
      {extras.includes('flowers') && edge('✿', 5)}
    </>
  )
}
