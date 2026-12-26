'use client'

import type { ReactNode } from 'react'
import { BREADS, CANDLES, COLORS, EMPTY_CONFIG, INK, PIPINGS } from '@/lib/cake-options'
import { sfx } from '@/lib/sfx'
import { CakeArt } from './cake/cake-art'
import { CandleArt } from './cake/candle-art'
import { PipingItem, ToppingGlyph } from './cake/glyphs'

export type Option = { name: string; thumb: ReactNode }

export function OptionGrid({
  label,
  options,
  value,
  onSelect,
  cols = 3,
}: {
  label: string
  options: Option[]
  value: number
  onSelect: (i: number) => void
  cols?: 3 | 6
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-3 ${cols === 6 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3'}`}>
      {options.map((o, i) => {
        const selected = value === i
        return (
          <button
            key={o.name}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              sfx.select()
              onSelect(i)
            }}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-[3px] border-foreground p-2 transition-transform active:translate-y-0.5 ${
              selected ? 'bg-accent shadow-[0_4px_0_0_var(--foreground)] -translate-y-0.5' : 'bg-card hover:-translate-y-0.5'
            }`}
          >
            <span className="flex h-16 w-full items-center justify-center overflow-hidden">{o.thumb}</span>
            <span className="text-center text-xs font-extrabold leading-tight sm:text-sm">{o.name}</span>
          </button>
        )
      })}
    </div>
  )
}

export const breadOptions: Option[] = BREADS.map((b) => ({
  name: b.name,
  thumb: (
    <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
      <circle cx={32} cy={32} r={26} fill={b.fill} stroke={INK} strokeWidth={3} />
      {[
        [22, 24], [38, 20], [30, 36], [44, 38], [20, 42], [34, 48],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.2} fill={b.dark} />
      ))}
    </svg>
  ),
}))

export const colorOptions: Option[] = COLORS.map((c) => ({
  name: c.name,
  thumb: (
    <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
      <circle cx={32} cy={32} r={26} fill={c.main} stroke={INK} strokeWidth={3} />
      <path d="M12 36 Q22 26 32 36 T52 36" fill="none" stroke={c.deep} strokeWidth={5} strokeLinecap="round" />
      <path d="M16 24 Q24 18 32 24" fill="none" stroke="#fffaf2" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
    </svg>
  ),
}))

export const designOptions = (colorIdx: number): Option[] =>
  ['Swags', 'Daisies', 'Polka dots', 'Drips', 'Hearts', 'Waves'].map((name, i) => ({
    name,
    thumb: (
      <div className="h-16 w-16">
        <div className="-mt-1 w-16 origin-top scale-100">
          <CakeArt mini config={{ ...EMPTY_CONFIG, color: colorIdx, design: i }} label={`${name} cake design`} />
        </div>
      </div>
    ),
  }))

export const pipingOptions = (colorIdx: number): Option[] => {
  const c = COLORS[colorIdx]
  return PIPINGS.map((name, i) => ({
    name,
    thumb: (
      <svg viewBox="0 0 90 30" className="h-10 w-full" aria-hidden>
        {[15, 45, 75].map((x, k) => (
          <g key={x} transform={`translate(${x} 15) scale(1.35)`}>
            <PipingItem kind={i} fill={k % 2 ? c.light : c.deep} fill2={c.a3} />
          </g>
        ))}
      </svg>
    ),
  }))
}

export const toppingOptions: Option[] = ['Cherries', 'Strawberries', 'Blueberries', 'Raspberries', 'Orange slices', 'Daisies & mint'].map(
  (name, i) => ({
    name,
    thumb: (
      <svg viewBox="-20 -24 40 44" className="h-14 w-14" aria-hidden>
        <ToppingGlyph kind={i} />
      </svg>
    ),
  }),
)

export const candleOptions: Option[] = CANDLES.map((c, i) => ({
  name: c.name,
  thumb: (
    <svg viewBox="-16 -150 32 160" className="h-16 w-auto" aria-hidden>
      <CandleArt design={i} name="" lit={false} />
    </svg>
  ),
}))
