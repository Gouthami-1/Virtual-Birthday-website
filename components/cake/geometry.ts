export const VIEW_W = 480
export const VIEW_H = 540
export const CX = 240
export const RX = 176
export const RY = 40
export const TOP_Y = 220
export const BOT_Y = 420
export const ZONES = [220, 290, 360, 420] as const
export const CANDLE_H = 96

export type Pt = { x: number; y: number; theta: number }

export function arcPoint(theta: number, y0: number, rx = RX, ry = RY): Pt {
  return { x: CX + rx * Math.cos(theta), y: y0 + ry * Math.sin(theta), theta }
}

/** Evenly spaced points along the visible front half of an ellipse. */
export function frontPoints(n: number, y0: number, rx = RX, ry = RY, from = 0.1, to = 0.9): Pt[] {
  if (n === 1) return [arcPoint(Math.PI / 2, y0, rx, ry)]
  return Array.from({ length: n }, (_, i) =>
    arcPoint(Math.PI * (from + ((to - from) * i) / (n - 1)), y0, rx, ry),
  )
}

export function ringPoints(n: number, y0: number, rx: number, ry: number): Pt[] {
  return Array.from({ length: n }, (_, i) => arcPoint((Math.PI * 2 * i) / n + 0.1, y0, rx, ry))
}

export function zonePath(y1: number, y2: number) {
  const l = CX - RX
  const r = CX + RX
  return `M${l} ${y1} A${RX} ${RY} 0 0 0 ${r} ${y1} L${r} ${y2} A${RX} ${RY} 0 0 1 ${l} ${y2} Z`
}

export function candleBaseY(dx: number) {
  const t = Math.max(0, 1 - (dx / RX) ** 2)
  return 205 + 20 * Math.sqrt(t)
}

/** Slot positions for n candles, indexed by arrival order (owner first, always centred). */
export function candleSlots(n: number): { x: number; y: number }[] {
  // Fixed seats by arrival order, so earlier candles never move.
  return Array.from({ length: n }, (_, i) => {
    const dx = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 31
    return { x: CX + dx, y: candleBaseY(dx) }
  })
}

export function clampToTop(x: number, y: number) {
  const nx = (x - CX) / 135
  const ny = (y - 224) / 30
  const d = Math.hypot(nx, ny)
  if (d <= 1) return { x, y }
  return { x: CX + (nx / d) * 135, y: 224 + (ny / d) * 30 }
}
