import { useId } from 'react'
import { CANDLES, INK } from '@/lib/cake-options'
import { CANDLE_H } from './geometry'

type Props = {
  design: number
  name: string
  lit?: boolean
  ignite?: boolean
  active?: boolean
}

const W = 14

function Marks({ kind, color }: { kind: number; color: string }) {
  const rows = Array.from({ length: 8 }, (_, i) => -CANDLE_H + 10 + i * 13)
  switch (kind) {
    case 0:
      return (
        <g stroke={color} strokeWidth={4} strokeLinecap="round">
          {rows.map((y) => (
            <path key={y} d={`M-14 ${y + 10} L14 ${y - 6}`} />
          ))}
        </g>
      )
    case 1:
      return (
        <g stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
          {rows.map((y) => (
            <path key={y} d={`M-12 ${y} q4 -7 8 0 t8 0 t8 0`} />
          ))}
        </g>
      )
    case 2:
      return (
        <g fill={color}>
          {rows.flatMap((y, i) =>
            [-5, 5].map((x) => <circle key={`${y}${x}`} cx={x + (i % 2 ? 3 : -3)} cy={y} r={2.6} />),
          )}
        </g>
      )
    case 3:
      return (
        <g stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {rows.map((y) => (
            <path key={y} d={`M-12 ${y} l4 -6 l4 6 l4 -6 l4 6 l4 -6`} />
          ))}
        </g>
      )
    case 4:
      return (
        <g fill={color}>
          {rows.map((y, i) => (
            <path
              key={y}
              transform={`translate(${i % 2 ? 4 : -4} ${y})`}
              d="M0 -4.5 L1.3 -1.4 L4.5 -1.2 L2 0.9 L2.9 4 L0 2.2 L-2.9 4 L-2 0.9 L-4.5 -1.2 L-1.3 -1.4Z"
            />
          ))}
        </g>
      )
    default:
      return (
        <g stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
          {rows.map((y) => (
            <path key={y} d={`M-12 ${y} a4 4 0 0 0 8 0 a4 4 0 0 0 8 0 a4 4 0 0 0 8 0`} />
          ))}
        </g>
      )
  }
}

export function CandleArt({ design, name, lit = true, ignite = false, active = false }: Props) {
  const id = useId().replace(/:/g, '')
  const d = CANDLES[design] ?? CANDLES[0]
  const textLen = Math.min(70, Math.max(18, name.length * 6.6))
  const squeeze = name.length * 6.6 > 70

  return (
    <g>
      <ellipse cx={0} cy={2} rx={14} ry={4.5} fill={INK} opacity={0.18} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <rect x={-W / 2} y={-CANDLE_H} width={W} height={CANDLE_H} rx={5} />
        </clipPath>
      </defs>
      <rect x={-W / 2} y={-CANDLE_H} width={W} height={CANDLE_H} rx={5} fill={d.base} />
      <g clipPath={`url(#clip-${id})`}>
        <Marks kind={design} color={d.mark} />
        <rect x={-W / 2} y={-90} width={W} height={76} fill={d.base} opacity={0.8} />
        <rect x={-W / 2} y={-CANDLE_H} width={5} height={CANDLE_H} fill="#fff" opacity={0.28} />
      </g>
      <rect x={-W / 2} y={-CANDLE_H} width={W} height={CANDLE_H} rx={5} fill="none" stroke={INK} strokeWidth={2} />
      <text
        transform={`translate(1 -52) rotate(-90)`}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={10.5}
        fontWeight={800}
        fill={d.text}
        textLength={squeeze ? textLen : undefined}
        lengthAdjust="spacingAndGlyphs"
        style={{ fontFamily: 'var(--font-gaegu), Gaegu, sans-serif', letterSpacing: '0.02em' }}
      >
        {name}
      </text>
      <path d={`M0 ${-CANDLE_H} L0 ${-CANDLE_H - 7}`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />

      {lit && (
        <g transform={`translate(0 ${-CANDLE_H - 6})`}>
          <g className={ignite ? 'flame-ignite' : undefined}>
            <circle className="glow-pulse" r={active ? 30 : 22} cy={-14} fill="url(#flame-glow)" />
            <g className="flame-flicker">
              <path
                d="M0 0 C-8 -6 -7 -17 0 -28 C7 -17 8 -6 0 0Z"
                fill="#ffb347"
                stroke={INK}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
              <path d="M0 -1 C-4 -4 -3.5 -10 0 -16 C3.5 -10 4 -4 0 -1Z" fill="#fff3a0" />
            </g>
          </g>
          {ignite &&
            [
              [-18, -34],
              [16, -40],
              [-8, -52],
              [10, -26],
              [22, -14],
              [-22, -18],
            ].map(([sx, sy], i) => (
              <circle
                key={i}
                className="spark"
                r={2.2}
                cy={-14}
                fill={i % 2 ? '#ffd36b' : '#f6a1c0'}
                style={{ ['--sx' as string]: `${sx}px`, ['--sy' as string]: `${sy}px`, animationDelay: `${i * 0.05}s` }}
              />
            ))}
        </g>
      )}
    </g>
  )
}
