'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { getMuted, setMuted, sfx, startMusic, subscribeSound } from '@/lib/sfx'

export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeSound, getMuted, () => false)
  const ref = useRef<HTMLButtonElement>(null)

  // Browsers block sound until the visitor interacts, so try now and again on the first tap or key.
  useEffect(() => {
    startMusic()
    const start = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) startMusic()
    }
    const events = ['pointerup', 'click', 'keydown']
    events.forEach((n) => window.addEventListener(n, start, true))
    return () => events.forEach((n) => window.removeEventListener(n, start, true))
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      className="chunky chunky-yellow !px-3 !py-2 !text-lg"
      style={{ position: 'fixed', left: 12, top: 12, zIndex: 50 }}
      aria-label={muted ? 'Turn music and sounds on' : 'Mute music and sounds'}
      aria-pressed={!muted}
      onClick={() => {
        if (muted) {
          setMuted(false)
          sfx.select()
        } else {
          sfx.back()
          setMuted(true)
        }
      }}
    >
      {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
      <span className="hidden sm:inline">{muted ? 'Play music' : 'Pause music'}</span>
    </button>
  )
}
