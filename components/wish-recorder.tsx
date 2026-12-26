'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, RotateCcw, Square } from 'lucide-react'
import { holdMusic, sfx } from '@/lib/sfx'

const MAX_SECONDS = 20

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return ''
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) =>
    MediaRecorder.isTypeSupported(m),
  ) ?? ''
}

export function WishRecorder({
  value,
  onChange,
}: {
  value: string | null
  onChange: (dataUrl: string | null) => void
}) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const stream = useRef<MediaStream | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current)
      stream.current?.getTracks().forEach((t) => t.stop())
      holdMusic('record', false)
    }
  }, [])

  // Removing the player (record again, next screen) does not fire "pause", so release it here.
  useEffect(() => () => holdMusic('preview', false), [value])
  const starting = useRef(false)

  function stop() {
    if (timer.current) clearInterval(timer.current)
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop()
  }

  async function start() {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Recording is not supported in this browser.')
      return
    }
    if (starting.current) return // ignore a double tap
    starting.current = true
    try {
      sfx.click()
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.current = s
      const mime = pickMime()
      const rec = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 96000 })
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.onstop = () => {
        s.getTracks().forEach((t) => t.stop())
        setRecording(false)
        holdMusic('record', false)
        const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' })
        const reader = new FileReader()
        reader.onload = () => {
          sfx.success()
          onChange(typeof reader.result === 'string' ? reader.result : null)
        }
        reader.readAsDataURL(blob)
      }
      recorder.current = rec
      holdMusic('record', true)
      rec.start()
      setRecording(true)
      setSeconds(0)
      timer.current = setInterval(() => {
        setSeconds((n) => {
          if (n + 1 >= MAX_SECONDS) stop()
          return n + 1
        })
      }, 1000)
    } catch {
      setError('Please allow the microphone to record your wish.')
      holdMusic('record', false)
      stream.current?.getTracks().forEach((t) => t.stop())
      sfx.error()
    } finally {
      starting.current = false
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {!value && !recording && (
        <button type="button" className="chunky chunky-mint" onClick={start}>
          <Mic className="h-5 w-5" aria-hidden /> Record your wish
        </button>
      )}

      {recording && (
        <div className="flex flex-col items-center gap-2" role="status" aria-live="polite">
          <button
            type="button"
            className="chunky rec-pulse"
            onClick={() => {
              sfx.click()
              stop()
            }}
          >
            <Square className="h-5 w-5 fill-current" aria-hidden /> Stop ({seconds}s)
          </button>
          <p className="text-sm font-bold text-muted-foreground">Recording... up to {MAX_SECONDS} seconds</p>
        </div>
      )}

      {value && !recording && (
        <div className="flex w-full flex-col items-center gap-2">
          <audio
            controls
            src={value}
            className="w-full max-w-xs"
            onPlay={() => holdMusic('preview', true)}
            onPause={() => holdMusic('preview', false)}
            onEnded={() => holdMusic('preview', false)}
          />
          <button
            type="button"
            className="chunky chunky-cream !px-4 !py-1.5 !text-base"
            onClick={() => {
              sfx.back()
              onChange(null)
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> Record again
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-center text-sm font-bold text-[#b3304f]">
          {error}
        </p>
      )}
    </div>
  )
}
