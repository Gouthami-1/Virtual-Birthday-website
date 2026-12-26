export const INK = '#3a3f63'
export const MAX_CANDLES = 10
export const MAX_NAME = 12

export type CakeConfig = {
  bread: number
  color: number
  design: number
  piping: number
  topping: number
  candle: number
}

export type Decor = { bg: number; bunting: 'a' | 'b' | 'none'; extras?: string[] }

export const BREADS = [
  { name: 'Vanilla', fill: '#fbe3a8', dark: '#e9c46b' },
  { name: 'Chocolate', fill: '#a8765a', dark: '#7c4f38' },
  { name: 'Strawberry', fill: '#f7b4c6', dark: '#e58aa6' },
  { name: 'Red velvet', fill: '#e38a8f', dark: '#c25b66' },
  { name: 'Lemon', fill: '#fff0a0', dark: '#f1d44f' },
  { name: 'Matcha', fill: '#bfdc9b', dark: '#93bd6a' },
] as const

export const COLORS = [
  { name: 'Strawberry', main: '#fcc9da', light: '#ffe6ee', deep: '#f48fb1', a1: '#f48fb1', a2: '#8fb8e8', a3: '#ffd36b' },
  { name: 'Blueberry', main: '#cfe3f8', light: '#e8f2fc', deep: '#8fb8e8', a1: '#8fb8e8', a2: '#f6a1c0', a3: '#ffd36b' },
  { name: 'Butter', main: '#fff0b3', light: '#fff8d9', deep: '#f5c94a', a1: '#f5c94a', a2: '#f6a1c0', a3: '#8fb8e8' },
  { name: 'Mint', main: '#d3eccf', light: '#ecf7e9', deep: '#9ccf96', a1: '#9ccf96', a2: '#f6a1c0', a3: '#ffb07c' },
  { name: 'Peach', main: '#ffd9c2', light: '#ffeee2', deep: '#ffa774', a1: '#ffa774', a2: '#8fb8e8', a3: '#f6a1c0' },
  { name: 'Lilac', main: '#e3d8f8', light: '#f1ebfc', deep: '#b8a0e8', a1: '#b8a0e8', a2: '#ffd36b', a3: '#f6a1c0' },
] as const

export const DESIGNS = ['Swags', 'Daisies', 'Polka dots', 'Drips', 'Hearts', 'Waves'] as const
export const PIPINGS = ['Shells', 'Pearls', 'Rosettes', 'Ruffle', 'Stars'] as const
export const TOPPINGS = ['Cherries', 'Strawberries', 'Blueberries', 'Raspberries', 'Orange slices', 'Daisies & mint'] as const

export const CANDLES = [
  { name: 'Berry stripe', base: '#ffd6e4', mark: '#f48fb1', text: '#a8325f' },
  { name: 'Sky swirl', base: '#d9ebfc', mark: '#8fb8e8', text: '#2c5c99' },
  { name: 'Sunny dots', base: '#fff2bd', mark: '#ffc94d', text: '#7d5900' },
  { name: 'Mint zigzag', base: '#dcf3d8', mark: '#8fcf8a', text: '#2b7336' },
  { name: 'Peach stars', base: '#ffe3d1', mark: '#ff9f66', text: '#9c4210' },
  { name: 'Lilac waves', base: '#e8defb', mark: '#b39ae6', text: '#563a9c' },
] as const

export const BACKGROUNDS = [
  { name: 'Peach cream', css: '#faf8f2' },
  { name: 'Sky cloud', css: 'linear-gradient(160deg, #dcefff 0%, #e8e3ff 55%, #fde4f0 100%)' },
  { name: 'Mint garden', css: 'linear-gradient(160deg, #dff5dc 0%, #e0f1fb 55%, #fff4cf 100%)' },
  { name: 'Lilac dream', css: 'linear-gradient(160deg, #eadffc 0%, #fde2ee 55%, #dff0fb 100%)' },
  { name: 'Butter sun', css: 'linear-gradient(160deg, #fff3c4 0%, #ffe4d2 55%, #ffe0ec 100%)' },
] as const

export const DEFAULT_DECOR: Decor = { bg: 0, bunting: 'b' }

export const EMPTY_CONFIG: CakeConfig = {
  bread: 0,
  color: 0,
  design: -1,
  piping: -1,
  topping: -1,
  candle: -1,
}

const inRange = (v: unknown, len: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < len

export function parseConfig(input: unknown): CakeConfig | null {
  if (!input || typeof input !== 'object') return null
  const c = input as Record<string, unknown>
  if (
    !inRange(c.bread, BREADS.length) ||
    !inRange(c.color, COLORS.length) ||
    !inRange(c.design, DESIGNS.length) ||
    !inRange(c.piping, PIPINGS.length) ||
    !inRange(c.topping, TOPPINGS.length) ||
    !inRange(c.candle, CANDLES.length)
  )
    return null
  return {
    bread: c.bread as number,
    color: c.color as number,
    design: c.design as number,
    piping: c.piping as number,
    topping: c.topping as number,
    candle: c.candle as number,
  }
}

export function parseDecor(input: unknown): Decor | null {
  if (!input || typeof input !== 'object') return null
  const d = input as Record<string, unknown>
  if (!inRange(d.bg, BACKGROUNDS.length)) return null
  if (d.bunting !== 'a' && d.bunting !== 'b' && d.bunting !== 'none') return null
  const extras = Array.isArray(d.extras) ? d.extras.filter((e): e is string => ['lights', 'bow', 'confetti', 'hearts', 'flowers'].includes(e as string)) : []
  return { bg: d.bg as number, bunting: d.bunting, extras }
}

export function cleanName(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const name = input.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()
  if (name.length < 1 || name.length > MAX_NAME) return null
  return name
}
