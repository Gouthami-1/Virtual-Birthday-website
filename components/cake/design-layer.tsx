import { COLORS, INK } from '@/lib/cake-options'
import { arcPoint, frontPoints } from './geometry'
import { Daisy, HEART } from './glyphs'

type Palette = (typeof COLORS)[number]

const line = { stroke: INK, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

function wavePath(y0: number, amp: number, waves: number) {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40
    const p = arcPoint(Math.PI * (0.03 + 0.94 * t), y0 + Math.sin(t * Math.PI * 2 * waves) * amp)
    return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`
  })
  return `M${pts.join('L')}`
}

function garland(y0: number, loops: number, drop: number) {
  const pts = frontPoints(loops + 1, y0, 146, 38, 0.04, 0.96)
  let d = `M${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    d += ` Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + drop} ${b.x} ${b.y}`
  }
  return { d, pts }
}

export function DesignLayer({ kind, c }: { kind: number; c: Palette }) {
  switch (kind) {
    case 0: {
      const top = garland(262, 6, 20)
      const low = garland(338, 7, 14)
      return (
        <g>
          <path d={top.d} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
          <path d={top.d} fill="none" stroke={c.a1} strokeWidth={6.5} strokeLinecap="round" />
          <path d={low.d} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <path d={low.d} fill="none" stroke={c.a2} strokeWidth={4.5} strokeLinecap="round" />
          {top.pts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={4.6} fill={c.a3} {...line} strokeWidth={1.6} />
          ))}
          {low.pts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={3.6} fill={c.a3} {...line} strokeWidth={1.4} />
          ))}
        </g>
      )
    }
    case 1: {
      const row = frontPoints(5, 325, 134, 34, 0.16, 0.84)
      const topDots = frontPoints(9, 255, 144, 37, 0.08, 0.92)
      const lowDots = frontPoints(9, 392, 144, 37, 0.08, 0.92)
      return (
        <g>
          {row.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${(i % 2 ? 12 : -8)})`}>
              <Daisy r={1.5} center={c.a3} />
            </g>
          ))}
          {[...topDots, ...lowDots].map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={3} fill={i % 2 ? c.a2 : c.a1} {...line} strokeWidth={1.2} />
          ))}
        </g>
      )
    }
    case 2: {
      const colors = [c.a1, c.a2, c.a3]
      const rows = [
        { pts: frontPoints(8, 254, 143, 37, 0.08, 0.92), r: 6.5 },
        { pts: frontPoints(10, 325, 144, 38, 0.06, 0.94), r: 4.5 },
        { pts: frontPoints(8, 392, 143, 37, 0.08, 0.92), r: 6.5 },
      ]
      return (
        <g>
          {rows.map((row, ri) =>
            row.pts.map((p, i) => (
              <circle
                key={`${ri}-${i}`}
                cx={p.x}
                cy={p.y}
                r={row.r}
                fill={ri === 1 ? (i % 2 ? '#fffaf2' : c.a1) : colors[(i + ri) % 3]}
                {...line}
                strokeWidth={1.5}
              />
            )),
          )}
        </g>
      )
    }
    case 3: {
      const drips = frontPoints(8, 220, 146, 39, 0.08, 0.92)
      const lens = [42, 74, 36, 84, 48, 70, 38, 60]
      return (
        <g>
          {drips.map((p, i) => {
            const y = p.y - 2
            const len = lens[i]
            return (
              <path
                key={i}
                d={`M${p.x - 9} ${y} L${p.x - 9} ${y + len} Q${p.x} ${y + len + 16} ${p.x + 9} ${y + len} L${p.x + 9} ${y} Z`}
                fill={c.deep}
                {...line}
                strokeWidth={1.8}
              />
            )
          })}
          {frontPoints(7, 392, 143, 37, 0.1, 0.9).map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={4.2} fill={i % 2 ? c.a3 : c.a2} {...line} strokeWidth={1.4} />
          ))}
        </g>
      )
    }
    case 4: {
      const big = frontPoints(6, 325, 136, 35, 0.14, 0.86)
      const small = frontPoints(7, 256, 143, 37, 0.1, 0.9)
      const low = frontPoints(7, 392, 143, 37, 0.1, 0.9)
      return (
        <g>
          {big.map((p, i) => (
            <path
              key={i}
              d={HEART}
              transform={`translate(${p.x} ${p.y - 2}) scale(2.1)`}
              fill={i % 2 ? c.a2 : c.a1}
              {...line}
              strokeWidth={0.9}
            />
          ))}
          {[...small, ...low].map((p, i) => (
            <path
              key={i}
              d={HEART}
              transform={`translate(${p.x} ${p.y - 1}) scale(1.1)`}
              fill={c.a3}
              {...line}
              strokeWidth={1.4}
            />
          ))}
        </g>
      )
    }
    default:
      return (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[
            { y: 252, col: c.a1 },
            { y: 325, col: c.a2 },
            { y: 394, col: c.a3 },
          ].map((w) => (
            <g key={w.y}>
              <path d={wavePath(w.y, 7, 7)} stroke={INK} strokeWidth={8} />
              <path d={wavePath(w.y, 7, 7)} stroke={w.col} strokeWidth={4.6} />
            </g>
          ))}
        </g>
      )
  }
}
