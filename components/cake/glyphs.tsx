import { INK } from '@/lib/cake-options'

const ink = { stroke: INK, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

function starPath(outer: number, inner: number, points = 5) {
  const pts: string[] = []
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (Math.PI * i) / points - Math.PI / 2
    pts.push(`${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

const STAR = starPath(10, 4.6)

export function PipingItem({ kind, fill, fill2 }: { kind: number; fill: string; fill2: string }) {
  switch (kind) {
    case 0:
      return (
        <g {...ink} strokeWidth={1.7}>
          <path d="M-10 5 Q-12 -7 0 -10 Q12 -7 10 5 Q0 11 -10 5Z" fill={fill} />
          <path d="M-5 4 Q-5 -3 -2 -7 M0 7 L0 -8 M5 4 Q5 -3 2 -7" fill="none" strokeWidth={1.2} />
        </g>
      )
    case 1:
      return (
        <g {...ink} strokeWidth={1.7}>
          <circle r={7.5} fill={fill} />
          <circle cx={-2.6} cy={-2.8} r={2} fill="#fffaf2" stroke="none" />
        </g>
      )
    case 2:
      return (
        <g {...ink} strokeWidth={1.5}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 6
            return <circle key={i} cx={Math.cos(a) * 6} cy={Math.sin(a) * 6} r={4.6} fill={fill} />
          })}
          <circle r={3.4} fill={fill2} />
        </g>
      )
    case 3:
      return (
        <path
          {...ink}
          strokeWidth={1.7}
          fill={fill}
          d="M-11 5 Q-11 -9 -3 -9 Q0 -4 3 -9 Q11 -9 11 5 Q5.5 0 0 5 Q-5.5 0 -11 5Z"
        />
      )
    default:
      return <path {...ink} strokeWidth={1.6} fill={fill} d={STAR} />
  }
}

export function ToppingGlyph({ kind }: { kind: number }) {
  switch (kind) {
    case 0:
      return (
        <g {...ink} strokeWidth={1.8}>
          <path d="M-6 3 Q-4 -14 6 -19" fill="none" stroke="#5a8f4c" strokeWidth={2} />
          <path d="M7 6 Q5 -12 6 -19" fill="none" stroke="#5a8f4c" strokeWidth={2} />
          <ellipse cx={11} cy={-21} rx={7} ry={3.2} fill="#a9d79f" transform="rotate(-25 11 -21)" />
          <circle cx={-6} cy={6} r={8.5} fill="#e5586a" />
          <circle cx={8} cy={9} r={8.5} fill="#ef6577" />
          <circle cx={-9} cy={3} r={2.2} fill="#fff" stroke="none" opacity={0.85} />
          <circle cx={5} cy={6} r={2.2} fill="#fff" stroke="none" opacity={0.85} />
        </g>
      )
    case 1:
      return (
        <g {...ink} strokeWidth={1.8}>
          <path d="M0 13 C-13 4 -14 -8 -6 -11 Q0 -8 6 -11 C14 -8 13 4 0 13Z" fill="#f0586b" />
          {[
            [-5, -3], [4, -4], [0, 2], [-6, 4], [5, 3], [0, 8],
          ].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx={1.1} ry={1.7} fill="#ffe08a" stroke="none" />
          ))}
          <path d="M-8 -11 L-4 -16 L0 -11 L4 -16 L8 -11 L4 -8 L0 -10 L-4 -8Z" fill="#a9d79f" />
        </g>
      )
    case 2:
      return (
        <g {...ink} strokeWidth={1.8}>
          {[
            [-8, 4], [8, 4], [0, -6],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={8} fill={i === 2 ? '#8da0e4' : '#7a8fd8'} />
              <path d={`M${x - 2.5} ${y - 1} l2.5 -2.5 l2.5 2.5 l-2.5 2.5z`} fill="#4f5fa8" strokeWidth={1} />
              <circle cx={x - 3.4} cy={y - 4} r={1.5} fill="#fff" stroke="none" opacity={0.8} />
            </g>
          ))}
        </g>
      )
    case 3:
      return (
        <g {...ink} strokeWidth={1.5}>
          <ellipse cx={5} cy={-14} rx={6} ry={3} fill="#a9d79f" transform="rotate(-30 5 -14)" />
          {[
            [-7, -4], [0, -5], [7, -4], [-10, 3], [-3, 2], [4, 2], [10, 3], [-6, 9], [1, 9], [7, 9],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={4.3} fill={i % 2 ? '#e8537a' : '#f06b8f'} />
          ))}
        </g>
      )
    case 4:
      return (
        <g {...ink} strokeWidth={1.8}>
          <circle r={13} fill="#ffb347" />
          <circle r={10} fill="#ffd68a" strokeWidth={1.2} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (Math.PI * i) / 3
            return (
              <path
                key={i}
                d={`M0 0 L${Math.cos(a) * 10} ${Math.sin(a) * 10}`}
                stroke="#fff6df"
                strokeWidth={1.8}
              />
            )
          })}
        </g>
      )
    default:
      return (
        <g {...ink} strokeWidth={1.5}>
          <ellipse cx={-9} cy={-3} rx={7} ry={3.2} fill="#a9d79f" transform="rotate(-35 -9 -3)" />
          <ellipse cx={9} cy={-3} rx={7} ry={3.2} fill="#8fcf8a" transform="rotate(35 9 -3)" />
          {Array.from({ length: 7 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 7
            return (
              <ellipse
                key={i}
                cx={Math.cos(a) * 7}
                cy={Math.sin(a) * 7 + 4}
                rx={4.2}
                ry={2.6}
                fill="#fffaf2"
                transform={`rotate(${(a * 180) / Math.PI} ${Math.cos(a) * 7} ${Math.sin(a) * 7 + 4})`}
              />
            )
          })}
          <circle cy={4} r={3.6} fill="#ffd36b" />
        </g>
      )
  }
}

export const HEART = 'M0 4 C-10 -3 -6 -11 0 -5 C6 -11 10 -3 0 4Z'

export function Daisy({ petal = '#fffaf2', center = '#ffd36b', r = 1 }: { petal?: string; center?: string; r?: number }) {
  return (
    <g {...ink} strokeWidth={1.4} transform={`scale(${r})`}>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (360 / 6) * i
        return <ellipse key={i} cx={0} cy={-7} rx={3.6} ry={5.6} fill={petal} transform={`rotate(${a})`} />
      })}
      <circle r={3.4} fill={center} />
    </g>
  )
}
