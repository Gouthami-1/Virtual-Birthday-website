'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, ChefHat } from 'lucide-react'
import {
  BREADS,
  CANDLES,
  COLORS,
  DEFAULT_DECOR,
  DESIGNS,
  EMPTY_CONFIG,
  MAX_CANDLES,
  MAX_NAME,
  PIPINGS,
  TOPPINGS,
  type CakeConfig,
} from '@/lib/cake-options'
import { saveOwnerKey } from '@/lib/owner-keys'
import { sfx } from '@/lib/sfx'
import { CakeArt, type CakeCandle } from './cake/cake-art'
import { HatFace } from './hat-face'
import {
  OptionGrid,
  breadOptions,
  candleOptions,
  colorOptions,
  designOptions,
  pipingOptions,
  toppingOptions,
} from './option-picker'
import { PartyShell } from './party-shell'
import { PartyTitle } from './party-title'
import { PhotoCropper } from './photo-cropper'
import { WishRecorder } from './wish-recorder'

const STEPS = [
  { key: 'name', title: 'Your name' },
  { key: 'bread', title: 'Sponge' },
  { key: 'color', title: 'Frosting' },
  { key: 'design', title: 'Design' },
  { key: 'piping', title: 'Piping' },
  { key: 'topping', title: 'Toppings' },
  { key: 'candle', title: 'Candle' },
  { key: 'photo', title: 'Photo' },
  { key: 'bake', title: 'Bake' },
] as const

export function Studio() {
  const router = useRouter()
  const [started, setStarted] = useState(false)
  const [step, setStep] = useState(0)
  const [furthest, setFurthest] = useState(0)
  const [name, setName] = useState('')
  const [config, setConfig] = useState<CakeConfig>(EMPTY_CONFIG)
  const [picked, setPicked] = useState<Partial<Record<keyof CakeConfig, boolean>>>({})
  const [wish, setWish] = useState<string | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [cropFile, setCropFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cakeRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!started) return
    // After the name, keep the cake at the top of the screen with the choices under it.
    const t = window.setTimeout(() => {
      if (step === 0) window.scrollTo({ top: 0, behavior: 'smooth' })
      else cakeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
    return () => window.clearTimeout(t)
  }, [step, started])

  function go(from: number) {
    const next = from + 1
    setFurthest(Math.max(furthest, next))
    setStep(next)
  }

  function pick(key: keyof CakeConfig, value: number) {
    setConfig((c) => ({ ...c, [key]: value }))
    setPicked((p) => ({ ...p, [key]: true }))
  }

  const trimmed = name.replace(/\s+/g, ' ').trim()

  const previewCandles: CakeCandle[] = useMemo(
    () =>
      config.candle >= 0 && trimmed
        ? [{ id: 'preview', name: trimmed, design: config.candle, isOwner: true, fresh: furthest > 6, lit: furthest > 6 }]
        : [],
    [config.candle, trimmed, furthest],
  )

  const designOpts = useMemo(() => designOptions(config.color), [config.color])
  const pipingOpts = useMemo(() => pipingOptions(config.color), [config.color])

  async function bake() {
    setSaving(true)
    setError(null)
    sfx.click()
    try {
      const res = await fetch('/api/cakes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ownerName: trimmed, config, photo, audio: wish }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Could not bake the cake')
      saveOwnerKey(data.slug, data.ownerKey)
      localStorage.setItem('my-last-cake', data.slug)
      sfx.success()
      router.push(`/cake/${data.slug}`)
    } catch (e) {
      sfx.error()
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setSaving(false)
    }
  }

  const current = STEPS[step]

  return (
    <PartyShell decor={DEFAULT_DECOR}>
      {!started && <PartyTitle subtitle="let's bake a cake" />}
      {!started && <HatFace photoUrl={photo} />}

      {!started && (
        <button
          type="button"
          className="chunky y2k mt-14 !px-8 !py-3 !text-2xl pop-in"
          onClick={() => {
            sfx.success()
            setStarted(true)
          }}
        >
          <ChefHat className="h-6 w-6" aria-hidden /> Start baking
        </button>
      )}

      {started && (
        <>
          <div className="mt-2 flex w-full max-w-md flex-col items-center">
            <HatFace photoUrl={photo} />
            <div ref={cakeRef} className="w-full">
              <CakeArt config={config} candles={previewCandles} label="Your cake so far" />
            </div>
          </div>

          <section
            key={step}
            className="sticker-card pop-in mt-5 flex w-full flex-col items-center gap-4 p-5"
            aria-live="polite"
          >
            {current.key === 'name' && (
              <>
                <h2 className="font-display text-3xl">Whose birthday is it?</h2>
                <label className="sr-only" htmlFor="owner-name">
                  Your name
                </label>
                <input
                  id="owner-name"
                  autoFocus
                  value={name}
                  maxLength={MAX_NAME}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && trimmed) {
                      sfx.click()
                      go(0)
                    }
                  }}
                  placeholder="Type your name"
                  className="w-full rounded-full border-[3px] border-foreground bg-background px-5 py-3 text-center text-xl font-extrabold placeholder:text-muted-foreground/70"
                />
                <p className="-mt-2 text-sm text-muted-foreground">Up to {MAX_NAME} letters, it goes on your candle.</p>
                <button
                  type="button"
                  className="chunky"
                  disabled={!trimmed}
                  onClick={() => {
                    sfx.click()
                    go(0)
                  }}
                >
                  Next
                </button>
              </>
            )}

            {current.key === 'bread' && (
              <>
                <h2 className="font-display text-3xl">Pick your sponge</h2>
                <OptionGrid label="Sponge" options={breadOptions} value={picked.bread ? config.bread : -1} onSelect={(i) => pick('bread', i)} />
                <button
                  type="button"
                  className="chunky"
                  disabled={!picked.bread}
                  onClick={() => {
                    sfx.click()
                    go(1)
                  }}
                >
                  Next
                </button>
              </>
            )}
            {current.key === 'color' && (
              <>
                <h2 className="font-display text-3xl">Frosting colour</h2>
                <OptionGrid label="Frosting colour" options={colorOptions} value={picked.color ? config.color : -1} onSelect={(i) => pick('color', i)} />
                <button
                  type="button"
                  className="chunky"
                  disabled={!picked.color}
                  onClick={() => {
                    sfx.click()
                    go(2)
                  }}
                >
                  Next
                </button>
              </>
            )}
            {current.key === 'design' && (
              <>
                <h2 className="font-display text-3xl">Decorate the sides</h2>
                <OptionGrid label="Cake design" options={designOpts} value={picked.design ? config.design : -1} onSelect={(i) => pick('design', i)} />
                <button
                  type="button"
                  className="chunky"
                  disabled={!picked.design}
                  onClick={() => {
                    sfx.click()
                    go(3)
                  }}
                >
                  Next
                </button>
              </>
            )}
            {current.key === 'piping' && (
              <>
                <h2 className="font-display text-3xl">Piping on the edges</h2>
                <OptionGrid label="Piping" options={pipingOpts} value={picked.piping ? config.piping : -1} onSelect={(i) => pick('piping', i)} />
                <button
                  type="button"
                  className="chunky"
                  disabled={!picked.piping}
                  onClick={() => {
                    sfx.click()
                    go(4)
                  }}
                >
                  Next
                </button>
              </>
            )}
            {current.key === 'topping' && (
              <>
                <h2 className="font-display text-3xl">Fresh toppings</h2>
                <OptionGrid label="Toppings" options={toppingOptions} value={picked.topping ? config.topping : -1} onSelect={(i) => pick('topping', i)} />
                <button
                  type="button"
                  className="chunky"
                  disabled={!picked.topping}
                  onClick={() => {
                    sfx.click()
                    go(5)
                  }}
                >
                  Next
                </button>
              </>
            )}

            {current.key === 'candle' && (
              <>
                <h2 className="font-display text-3xl">Choose your candle</h2>
                <OptionGrid
                  label="Candle"
                  options={candleOptions}
                  value={config.candle}
                  onSelect={(i) => setConfig((c) => ({ ...c, candle: i }))}
                />
                <div className="flex w-full flex-col items-center gap-2 rounded-2xl bg-muted p-4">
                  <p className="font-display text-xl">Make a wish (optional)</p>
                  <WishRecorder value={wish} onChange={setWish} />
                </div>
                <button
                  type="button"
                  className="chunky"
                  disabled={config.candle < 0}
                  onClick={() => {
                    sfx.light()
                    go(6)
                  }}
                >
                  Light it
                </button>
              </>
            )}

            {current.key === 'photo' && (
              <>
                <h2 className="font-display text-3xl">Add your photo</h2>
                <p className="-mt-2 text-center text-sm text-muted-foreground text-pretty">
                  Your face goes right under the party hat.
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Choose a photo"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (!f) return
                    if (f.size > 20 * 1024 * 1024) {
                      setError('That photo is too large. Try one under 20 MB.')
                      return
                    }
                    setError(null)
                    setCropFile(f)
                  }}
                />
                <button
                  type="button"
                  className="chunky chunky-blue"
                  onClick={() => {
                    sfx.click()
                    fileRef.current?.click()
                  }}
                >
                  <Camera className="h-5 w-5" aria-hidden /> {photo ? 'Change photo' : 'Upload photo'}
                </button>
                <div className="flex gap-3">
                  <button
                    type="button"
                    className="chunky chunky-cream"
                    onClick={() => {
                      sfx.back()
                      go(7)
                    }}
                  >
                    {photo ? 'Looks good' : 'Skip'}
                  </button>
                </div>
              </>
            )}

            {current.key === 'bake' && (
              <>
                <h2 className="font-display text-3xl">Ready to bake?</h2>
                <p className="text-center text-pretty text-muted-foreground">
                  We will save {trimmed}&apos;s cake and give you a link. You can share it with only {MAX_CANDLES - 1} friends.
                </p>
                <button type="button" className="chunky !px-8 !py-3 !text-2xl" disabled={saving} onClick={bake}>
                  <ChefHat className="h-6 w-6" aria-hidden /> {saving ? 'Baking...' : 'Bake my cake'}
                </button>
              </>
            )}

            {step > 0 && (
              <button
                type="button"
                className="chunky chunky-cream !px-4 !py-1.5 !text-base"
                disabled={saving}
                onClick={() => {
                  sfx.back()
                  setStep(step - 1)
                }}
              >
                Back
              </button>
            )}

            {error && (
              <p role="alert" className="text-center text-sm font-bold text-[#b3304f]">
                {error}
              </p>
            )}
          </section>
        </>
      )}

      {cropFile && (
        <PhotoCropper
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onDone={(url) => {
            setPhoto(url)
            setCropFile(null)
          }}
        />
      )}
    </PartyShell>
  )
}
