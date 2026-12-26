'use client'

import { useEffect, useRef, useState } from 'react'
import { cheer, holdMusic, loadCheer, sfx } from '@/lib/sfx'

/** Listens for a sustained, loud, low-pitched rush of air: a blow rather than speech. */
export function BlowButton({ onBlown, count }: { onBlown: () => void; count: number }) {
  const [msg, setMsg] = useState('')
  const busy = useRef(false)
  const cleanup = useRef<(() => void) | null>(null)
  useEffect(() => () => cleanup.current?.(), []) // leaving the page turns the microphone off

  async function listen() {
    if (busy.current) return
    busy.current = true
    sfx.click()
    void loadCheer()
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    } catch {
      busy.current = false
      return setMsg('Allow the microphone, then tap again.')
    }
    holdMusic('blow', true)
    const ctx = new AudioContext()
    await ctx.resume()
    const an = ctx.createAnalyser()
    ctx.createMediaStreamSource(stream).connect(an)
    const bins = new Uint8Array(an.frequencyBinCount)
    const hz = ctx.sampleRate / an.fftSize
    const avg = (a: number, b: number) => bins.slice(Math.round(a / hz), Math.round(b / hz)).reduce((s, v) => s + v, 0) / Math.round((b - a) / hz)
    let hits = 0
    let ticks = 0
    setMsg('Blow into your phone now!')
    let t: ReturnType<typeof setInterval> | undefined
    const release = () => {
      cleanup.current = null
      busy.current = false
      clearInterval(t)
      stream.getTracks().forEach((x) => x.stop())
      void ctx.close()
      holdMusic('blow', false)
    }
    cleanup.current = release
    t = setInterval(() => {
      an.getByteFrequencyData(bins)
      const low = avg(40, 400)
      hits = low > 145 && low > avg(1500, 4000) + 20 ? hits + 1 : 0
      if (hits < 5 && ++ticks < 160) return
      if (hits < 5) {
        release()
        return setMsg('I could not hear a blow. Tap to try again.')
      }
      void cheer() // holds the music before the microphone hold is released
      release()
      setMsg('Happy birthday!')
      onBlown()
    }, 50)
  }
  return (
    <div className="mb-3 mt-12 flex flex-col items-center gap-2">
      <button type="button" className="chunky y2k !px-8 !py-3 !text-2xl" onClick={listen}>{count > 1 ? 'Blow your candles' : 'Blow your candle'} {count === 2 ? 'Blow your candle' : 'Blow the candles'}</button>
      <p role="status">{msg}</p>
    </div>
  )
}
