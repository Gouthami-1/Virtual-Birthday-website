'use client'

type Listener = () => void

let ctx: AudioContext | null = null
let master: GainNode | null = null
let impulse: AudioBuffer | null = null
/** One run of the birthday tune. Stopping it silences every note and echo it has queued. */
let music: { input: GainNode; send: GainNode; out: GainNode; timer: ReturnType<typeof setInterval> } | null = null
let nextLoopAt = 0
let musicWanted = false
/** Reasons the tune must be silent right now: a wish, a recording, the applause and so on. */
const holds = new Set<string>()

const MUSIC_LEVEL = 0.9
const STORAGE_KEY = 'cake-sound-off'
const listeners = new Set<Listener>()
let muted = false
let hydrated = false

function hydrate() {
  if (hydrated || typeof window === 'undefined') return
  hydrated = true
  try {
    muted = window.localStorage.getItem(STORAGE_KEY) === '1' // on unless the visitor paused it
  } catch {
    // Storage is blocked in some private windows.
  }
}

export function subscribeSound(cb: Listener) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function getMuted() {
  hydrate()
  return muted
}

function emit() {
  listeners.forEach((l) => l())
}

function ensureContext() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    try {
      ctx = new Ctor()
    } catch {
      return null
    }
    // A limiter on the way out, so loud sounds never clip or crackle.
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -4
    limiter.knee.value = 4
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.2
    limiter.connect(ctx.destination)
    master = ctx.createGain()
    master.gain.value = 0.9
    master.connect(limiter)

    const length = Math.floor(ctx.sampleRate * 2.2)
    impulse = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6)
    }
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  return ctx
}

function blip(freqs: number[], step = 0.055, type: OscillatorType = 'square', vol = 0.07) {
  const c = ensureContext()
  if (!c || !master) return
  const t0 = c.currentTime
  freqs.forEach((f, i) => {
    const osc = c.createOscillator()
    const g = c.createGain()
    const t = t0 + i * step
    osc.type = type
    osc.frequency.setValueAtTime(f, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + step * 1.5)
    osc.connect(g)
    g.connect(master!)
    osc.start(t)
    osc.stop(t + step * 1.6)
  })
}

function chirp(from: number, to: number) {
  const c = ensureContext()
  if (!c || !master) return
  const o = c.createOscillator()
  const g = c.createGain()
  const t = c.currentTime
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + 0.07)
  g.gain.setValueAtTime(0.22, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.11)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.12)
}

export const sfx = {
  click: () => chirp(500, 1600),
  select: () => chirp(700, 2200),
  pop: () => blip([392, 587, 880], 0.06, 'triangle', 0.1),
  back: () => chirp(1300, 450),
  error: () => blip([196, 147], 0.09, 'sawtooth', 0.05),
  success: () => blip([523, 659, 784, 1047, 784, 1047, 1319], 0.085, 'square', 0.06),
  light: () => blip([880, 1175, 1568], 0.07, 'triangle', 0.09),
}

const BPM = 84
const BEAT = 60 / BPM

// [midi, beats]
const MELODY: [number, number][] = [
  [67, 0.75], [67, 0.25], [69, 1], [67, 1],
  [72, 1], [71, 2],
  [67, 0.75], [67, 0.25], [69, 1], [67, 1],
  [74, 1], [72, 2],
  [67, 0.75], [67, 0.25], [79, 1], [76, 1],
  [72, 1], [71, 1], [69, 1],
  [77, 0.75], [77, 0.25], [76, 1], [72, 1],
  [74, 1], [72, 2],
]

const CHORDS = {
  C: { bass: 48, tones: [60, 64, 67] },
  G: { bass: 43, tones: [59, 62, 67] },
  F: { bass: 41, tones: [57, 60, 65] },
}
const BARS: (keyof typeof CHORDS)[] = ['C', 'G', 'G', 'C', 'C', 'C', 'F', 'C']
const LOOP_BEATS = 8 * 3 + 3

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function pluck(time: number, midi: number, dur: number, vol: number, bell = true) {
  if (!ctx || !music) return
  const osc = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const g = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = bell ? 3200 : 900
  osc.type = bell ? 'triangle' : 'sine'
  osc2.type = 'sine'
  osc.frequency.value = mtof(midi)
  osc2.frequency.value = mtof(midi) * (bell ? 2 : 1)
  g.gain.setValueAtTime(0.0001, time)
  g.gain.exponentialRampToValueAtTime(vol, time + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(dur, 0.5) * (bell ? 1.9 : 1.2))
  osc.connect(lp)
  osc2.connect(lp)
  lp.connect(g)
  g.connect(music.input)
  g.connect(music.send)
  osc.start(time)
  osc2.start(time)
  const end = time + Math.max(dur, 0.5) * 2.2
  osc.stop(end)
  osc2.stop(end)
  osc.onended = () => g.disconnect() // free finished notes so long visits stay smooth
}

function scheduleLoop(start: number) {
  let t = start
  MELODY.forEach(([m, b]) => {
    pluck(t, m, b * BEAT, 0.16)
    t += b * BEAT
  })
  BARS.forEach((chord, bar) => {
    const { bass, tones } = CHORDS[chord]
    const barStart = start + bar * 3 * BEAT
    pluck(barStart, bass, BEAT * 2, 0.17, false)
    pluck(barStart + BEAT, tones[0] - 12 + 12, BEAT, 0.05, false)
    pluck(barStart + BEAT * 2, tones[1], BEAT, 0.05, false)
  })
}

function musicTick() {
  if (!ctx || !music) return
  if (nextLoopAt < ctx.currentTime + 3) {
    if (nextLoopAt < ctx.currentTime) nextLoopAt = ctx.currentTime + 0.1
    scheduleLoop(nextLoopAt)
    nextLoopAt += LOOP_BEATS * BEAT
  }
}

/** Starts or stops the tune to match what the page is doing. */
function syncMusic() {
  const play = musicWanted && !muted && holds.size === 0
  if (play && !music) {
    const c = ensureContext()
    if (!c || !master) return
    const input = c.createGain()
    const send = c.createGain()
    const out = c.createGain()
    const echo = c.createConvolver()
    echo.buffer = impulse
    send.gain.value = 0.55
    input.connect(out)
    send.connect(echo)
    echo.connect(out)
    out.connect(master)
    out.gain.setValueAtTime(0, c.currentTime)
    out.gain.linearRampToValueAtTime(MUSIC_LEVEL, c.currentTime + 0.2)
    music = { input, send, out, timer: setInterval(musicTick, 500) }
    nextLoopAt = c.currentTime + 0.1
    musicTick()
  } else if (!play && music && ctx) {
    const { out, timer } = music
    music = null
    clearInterval(timer)
    const t = ctx.currentTime
    out.gain.cancelScheduledValues(t)
    out.gain.setValueAtTime(out.gain.value, t)
    out.gain.linearRampToValueAtTime(0, t + 0.08) // short fade, so there is no click
    setTimeout(() => out.disconnect(), 200)
  }
}

export function startMusic() {
  hydrate()
  if (muted) return
  if (!ensureContext()) return
  musicWanted = true
  syncMusic()
}

export function setMuted(value: boolean) {
  hydrate()
  muted = value
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
  } catch {
    // Still works for this visit.
  }
  if (value) {
    syncMusic()
  } else {
    startMusic()
  }
  emit()
}

/** Switches the tune off while something else needs to be heard, and back on afterwards. */
export function holdMusic(reason: string, on: boolean) {
  if (on) holds.add(reason)
  else holds.delete(reason)
  syncMusic()
}

/** Gain that brings a quiet recording up to a clear, even level. */
function loudness(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0)
  const size = Math.max(1, Math.floor(buffer.sampleRate * 0.05))
  const levels: number[] = []
  for (let i = 0; i + size <= data.length; i += size) {
    let sum = 0
    for (let j = i; j < i + size; j++) sum += data[j] * data[j]
    levels.push(Math.sqrt(sum / size))
  }
  levels.sort((a, b) => b - a)
  const loud = levels.slice(0, Math.max(1, Math.floor(levels.length * 0.3)))
  const rms = loud.reduce((s, v) => s + v, 0) / loud.length
  return Math.min(8, Math.max(1, 0.2 / (rms || 0.2)))
}

/** Plays a recorded wish loud and clear. Returns a function that stops it. */
export async function playWish(blob: Blob, onEnd: () => void, isCurrent: () => boolean) {
  stopCheer() // applause must not talk over a wish
  const c = ensureContext()
  if (c && master) {
    const buffer = await blob
      .arrayBuffer()
      .then((b) => c.decodeAudioData(b))
      .catch(() => null)
    if (!isCurrent()) return null
    if (buffer && c.state === 'running') {
      const src = c.createBufferSource()
      const gain = c.createGain()
      src.buffer = buffer
      gain.gain.value = loudness(buffer)
      src.connect(gain).connect(master)
      src.onended = onEnd
      src.start(c.currentTime + 0.25) // lets the tap sound and the music fade finish first
      return () => {
        src.onended = null
        src.stop()
        gain.disconnect()
      }
    }
  }
  if (!isCurrent()) return null
  // Fallback for browsers that cannot decode this recording format with Web Audio.
  const url = URL.createObjectURL(blob)
  const audio = new Audio(url)
  const stop = () => {
    audio.onended = null
    audio.pause()
    URL.revokeObjectURL(url)
  }
  audio.onended = () => {
    stop()
    onEnd()
  }
  try {
    await audio.play()
  } catch (e) {
    stop()
    throw e
  }
  return stop
}

let cheerFile: Promise<AudioBuffer | null> | null = null

/** Loads public/applause.mp3. Call during a tap so the browser allows sound. */
export function loadCheer() {
  const c = ensureContext()
  if (!c) return Promise.resolve(null)
  cheerFile ??= fetch('/applause.mp3')
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing'))))
    .then((b) => c.decodeAudioData(b))
    .catch(() => {
      cheerFile = null
      return null
    })
  return cheerFile
}

let cheering: AudioBufferSourceNode | null = null
let cheerRequest = 0

export function stopCheer() {
  cheerRequest++
  if (cheering) {
    cheering.onended = null
    cheering.stop()
    cheering = null
  }
  holdMusic('cheer', false)
}

export async function cheer() {
  stopCheer() // never two rounds of applause on top of each other
  const mine = cheerRequest
  holdMusic('cheer', true)
  const buffer = await loadCheer()
  if (mine !== cheerRequest) return
  if (!buffer || !ctx || !master) return holdMusic('cheer', false)
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.connect(master)
  src.onended = () => holdMusic('cheer', false)
  src.start()
  cheering = src
}
