'use client'

import { useMemo, useRef, useState } from 'react'
import { BREADS, COLORS, INK, type CakeConfig } from '@/lib/cake-options'
import { CandleArt } from './candle-art'
import { DesignLayer } from './design-layer'
import { PipingItem, ToppingGlyph } from './glyphs'
import {
  BOT_Y,
  CX,
  RX,
  RY,
  TOP_Y,
  VIEW_H,
  VIEW_W,
  ZONES,
  candleSlots,
  clampToTop,
  frontPoints,
  ringPoints,
  zonePath,
} from './geometry'

export type CakeCandle = {
  id: string
  name: string
  design: number
  isOwner: boolean
  hasAudio?: boolean
  fresh?: boolean
  lit?: boolean
}

type Props = {
  config: CakeConfig
  candles?: CakeCandle[]
  onCandleClick?: (candle: CakeCandle) => void
  showAudioBadge?: boolean
  activeId?: string | null
  mini?: boolean
  blown?: boolean
  label?: string
}

type Drag = { id: string; startX: number; startY: number; baseDx: number; baseDy: number; moved: boolean }

function plateScallop() {
  const pts = Array.from({ length: 160 }, (_, i) => {
    const t = (Math.PI * 2 * i) / 160
    const r = 1 + 0.025 * Math.sin(t * 36)
    return `${(CX + 236 * r * Math.cos(t)).toFixed(1)} ${(438 + 58 * r * Math.sin(t)).toFixed(1)}`
  })
  return `M${pts.join('L')}Z`
}
const SCALLOP = plateScallop()

export function CakeArt({
  config,
  candles = [],
  onCandleClick,
  showAudioBadge = false,
  activeId = null,
  mini = false,
  blown = false,
  label = 'Birthday cake',
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const [offsets, setOffsets] = useState<Record<string, { dx: number; dy: number }>>({})
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [wiggleId, setWiggleId] = useState<string | null>(null)

  const bread = BREADS[config.bread] ?? BREADS[0]
  const c = COLORS[config.color] ?? COLORS[0]
  const slots = useMemo(() => candleSlots(candles.length), [candles.length])

  const topRing = useMemo(() => {
    if (config.piping < 0) return []
    return ringPoints(22, TOP_Y, 165, 33).sort((a, b) => a.y - b.y)
  }, [config.piping])
  const bottomRing = useMemo(
    () => (config.piping < 0 ? [] : frontPoints(15, BOT_Y, 173, 38, 0.03, 0.97)),
    [config.piping],
  )
  const toppingPts = useMemo(
    () => (config.topping < 0 ? [] : frontPoints(8, TOP_Y + 2, 134, 28, 0.1, 0.9)),
    [config.topping],
  )

  const crumbs = useMemo(
    () =>
      frontPoints(16, 325, 165, 36, 0.06, 0.94).map((p, i) => ({
        x: p.x + ((i * 7) % 5) - 2,
        y: p.y + ((i * 11) % 18) - 9,
      })),
    [],
  )

  function toSvgScale() {
    const ctm = svgRef.current?.getScreenCTM()
    return ctm ? ctm.a : 1
  }

  function onPointerDown(e: React.PointerEvent<SVGGElement>, candle: CakeCandle) {
    return // candles stay in their seats
    e.currentTarget.setPointerCapture(e.pointerId)
    const o = offsets[candle.id] ?? { dx: 0, dy: 0 }
    dragRef.current = {
      id: candle.id,
      startX: e.clientX,
      startY: e.clientY,
      baseDx: o.dx,
      baseDy: o.dy,
      moved: false,
    }
  }

  function onPointerMove(e: React.PointerEvent<SVGGElement>, index: number) {
    const d = dragRef.current
    if (!d) return
    const scale = toSvgScale()
    const mx = e.clientX - d.startX
    const my = e.clientY - d.startY
    if (!d.moved && Math.hypot(mx, my) < 5) return
    d.moved = true
    setDraggingId(d.id)
    const slot = slots[index]
    const target = clampToTop(slot.x + d.baseDx + mx / scale, slot.y + d.baseDy + my / scale)
    setOffsets((prev) => ({ ...prev, [d.id]: { dx: target.x - slot.x, dy: target.y - slot.y } }))
  }

  function onPointerUp(candle: CakeCandle) {
    const d = dragRef.current
    dragRef.current = null
    setDraggingId(null)
    if (d && !d.moved) {
      setWiggleId(candle.id)
      window.setTimeout(() => setWiggleId(null), 450)
      onCandleClick?.(candle)
    }
  }

  const hasOffsets = Object.keys(offsets).length > 0

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={label}
      >
        <defs>
          <radialGradient id="flame-glow">
            <stop offset="0%" stopColor="#ffe27a" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#ffc15e" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffc15e" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="body-shade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={INK} stopOpacity="0.16" />
            <stop offset="28%" stopColor={INK} stopOpacity="0" />
            <stop offset="76%" stopColor={INK} stopOpacity="0" />
            <stop offset="100%" stopColor={INK} stopOpacity="0.14" />
          </linearGradient>
          <filter id="wobble" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" />
          </filter>
        </defs>

        <g filter={mini ? undefined : 'url(#wobble)'} strokeLinejoin="round" strokeLinecap="round">
          <path d={SCALLOP} fill="#fffaf2" stroke="#8fb8e8" strokeWidth={3} />
          <ellipse cx={CX} cy={438} rx={224} ry={47} fill="#bcd3f0" stroke={INK} strokeWidth={2.4} />
          <ellipse cx={CX} cy={438} rx={198} ry={39} fill="#d6e5f9" />

          <ellipse cx={CX} cy={470} rx={180} ry={14} fill={INK} opacity={0.18} />

          <path d={zonePath(ZONES[2], ZONES[3])} fill={c.main} stroke={INK} strokeWidth={2.4} />
          <path d={zonePath(ZONES[1], ZONES[2])} fill={bread.fill} stroke={INK} strokeWidth={2.4} />
          {crumbs.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={1.6} fill={bread.dark} />
          ))}
          <path d={zonePath(ZONES[0], ZONES[1])} fill={c.light} stroke={INK} strokeWidth={2.4} />
          <path
            d={`${zonePath(ZONES[0], ZONES[3])}`}
            fill="url(#body-shade)"
            stroke="none"
            pointerEvents="none"
          />

          {config.design >= 0 && <DesignLayer kind={config.design} c={c} />}

          <ellipse cx={CX} cy={TOP_Y} rx={RX} ry={RY} fill={c.main} stroke={INK} strokeWidth={2.4} />
          <ellipse cx={CX} cy={TOP_Y + 2} rx={140} ry={27} fill={c.light} opacity={0.6} />

          {topRing.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <PipingItem kind={config.piping} fill={i % 2 ? c.light : c.deep} fill2={c.a3} />
            </g>
          ))}
          {bottomRing.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y}) scale(1.15)`}>
              <PipingItem kind={config.piping} fill={i % 2 ? c.a2 : c.deep} fill2={c.a3} />
            </g>
          ))}

          {toppingPts.map((p, i) => (
            <g
              key={i}
              transform={`translate(${p.x} ${p.y + 2}) rotate(${((i * 37) % 30) - 15}) scale(${i % 2 ? 0.9 : 1.05})`}
            >
              <ToppingGlyph kind={config.topping} />
            </g>
          ))}
        </g>

        {candles.map((candle, i) => {
          const slot = slots[i]
          const o = offsets[candle.id] ?? { dx: 0, dy: 0 }
          const dragging = draggingId === candle.id
          const x = slot.x + o.dx
          const y = slot.y + o.dy
          return (
            <g
              key={candle.id}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                transition: dragging ? 'none' : 'transform 0.7s cubic-bezier(0.3, 1.2, 0.5, 1)',
              }}
            >
              <g className={candle.fresh ? 'candle-drop' : undefined}>
                <g
                  className={wiggleId === candle.id ? 'wiggle' : undefined}
                  style={{
                    cursor: mini ? 'default' : 'pointer',
                    touchAction: 'none',
                    transformBox: 'fill-box',
                    transformOrigin: '50% 100%',
                  }}
                  role={mini ? undefined : 'button'}
                  tabIndex={mini ? undefined : 0}
                  aria-label={
                    candle.hasAudio && showAudioBadge
                      ? `Play wish from ${candle.name}`
                      : `Candle from ${candle.name}`
                  }
                  onPointerDown={(e) => onPointerDown(e, candle)}
                  onPointerMove={(e) => onPointerMove(e, i)}
                  onClick={() => onCandleClick?.(candle)}
                  onPointerCancel={() => {
                    dragRef.current = null
                    setDraggingId(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onCandleClick?.(candle)
                    }
                  }}
                >
                  <rect x={-15} y={-150} width={30} height={158} fill="transparent" />
                  <CandleArt
                    lit={!blown && candle.lit !== false}
                    design={candle.design}
                    name={candle.name}
                    ignite={candle.fresh}
                    active={activeId === candle.id}
                  />
                  {blown && [0, 1, 2].map((n) => <circle key={n} className="smoke" cy={-112} r={6} fill="#9a9aa8" style={{ animationDelay: `${n * 0.4}s` }} />)}
                  {showAudioBadge && candle.hasAudio && (
                    <g transform="translate(0 15)" pointerEvents="none">
                      <circle r={7.5} fill="#f6a1c0" stroke={INK} strokeWidth={1.6} />
                      <path d="M-2.2 -3 L3.2 0 L-2.2 3Z" fill="#fff" />
                    </g>
                  )}
                </g>
              </g>
            </g>
          )
        })}
      </svg>
      {hasOffsets && (
        <button
          type="button"
          className="chunky chunky-cream !px-4 !py-1.5 !text-base"
          onClick={() => setOffsets({})}
        >
          Tidy candles
        </button>
      )}
    </div>
  )
}
