import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export const MAX_AUDIO_CHARS = 1_600_000
export const MAX_PHOTO_CHARS = 1_200_000

export function newSlug() {
  return randomBytes(6).toString('base64url')
}

export function newOwnerKey() {
  return randomBytes(24).toString('base64url')
}

export function hashKey(key: string) {
  return createHash('sha256').update(key).digest('hex')
}

export function keyMatches(key: string | null | undefined, storedHash: string) {
  if (!key || key.length > 128) return false
  const a = Buffer.from(hashKey(key))
  const b = Buffer.from(storedHash)
  return a.length === b.length && timingSafeEqual(a, b)
}

const AUDIO_RE = /^data:(audio\/[a-z0-9.+-]+)(?:;codecs=[^;,]+)?;base64,([A-Za-z0-9+/=]+)$/i
const PHOTO_RE = /^data:(image\/(?:png|webp|jpeg));base64,([A-Za-z0-9+/=]+)$/i

export function isValidAudio(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_AUDIO_CHARS && AUDIO_RE.test(value)
}

export function isValidPhoto(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_PHOTO_CHARS && PHOTO_RE.test(value)
}

export function decodeDataUrl(value: string, kind: 'audio' | 'photo') {
  const m = (kind === 'audio' ? AUDIO_RE : PHOTO_RE).exec(value)
  if (!m) return null
  return { mime: m[1].toLowerCase(), bytes: Buffer.from(m[2], 'base64') }
}
