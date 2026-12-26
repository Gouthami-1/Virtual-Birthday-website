'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Check, Copy, Share2, Square } from 'lucide-react'
import {
  BACKGROUNDS,
  DEFAULT_DECOR,
  MAX_CANDLES,
  MAX_NAME,
  type CakeConfig,
  type Decor,
} from '@/lib/cake-options'
import { markWished, saveOwnerKey, useHasWished, useOwnerKey } from '@/lib/owner-keys'
import { cheer, holdMusic, playWish, sfx } from '@/lib/sfx'
import { BlowButton } from './blow-button'
import { CakeArt, type CakeCandle } from './cake/cake-art'
import { HatFace } from './hat-face'
import { OptionGrid, candleOptions } from './option-picker'
import { PartyShell } from './party-shell'
import { PartyTitle } from './party-title'
import { WishRecorder } from './wish-recorder'

type CakeData = {
  slug: string
  ownerName: string
  config: CakeConfig
  decor: Decor | null
  photoUrl: string | null
  candles: { id: string; name: string; design: number; isOwner: boolean; hasAudio: boolean }[]
}

const fetcher = async (url: string): Promise<CakeData> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(res.status === 404 ? 'not-found' : 'failed')
  return res.json()
}

export function CakeView({ slug }: { slug: string }) {
  const ownerKey = useOwnerKey(slug)
  const hasWished = useHasWished(slug)
  const isOwner = Boolean(ownerKey)
  // The owner's page checks more often, so a friend's candle shows up within seconds.
  const { data, error, mutate } = useSWR(`/api/cakes/${slug}`, fetcher, { refreshInterval: isOwner ? 5000 : 30000 })

  const [origin, setOrigin] = useState('')
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const seen = useRef<Set<string> | null>(null)
  const [playing, setPlaying] = useState<{ id: string; name: string } | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const stopRef = useRef<(() => void) | null>(null)
  const request = useRef(0) // only the newest tap may play, so two wishes never overlap

  const [fName, setFName] = useState('')
  const [fDesign, setFDesign] = useState(-1)
  const [fAudio, setFAudio] = useState<string | null>(null)
  const [fStep, setFStep] = useState(0)
  const [sending, setSending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [copied, setCopied] = useState(false)
  const [blown, setBlown] = useState(false)
  useEffect(() => setBlown(window.location.search === '?blown'), [])
  const [decorated, setDecorated] = useState(true)
  useEffect(() => setDecorated(localStorage.getItem(`decorated-${slug}`) === '1'), [slug])
  const [ownerError, setOwnerError] = useState<string | null>(null)
  const [celebrate, setCelebrate] = useState(false)

  useEffect(() => {
    setOrigin(window.location.origin)
    const m = /^#key=([\w-]+)$/.exec(window.location.hash)
    if (m) {
      saveOwnerKey(slug, m[1])
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [slug])

  useEffect(() => {
    if (!data) return
    const ids = new Set(data.candles.map((c) => c.id))
    if (seen.current) {
      const added = [...ids].filter((id) => !seen.current!.has(id))
      if (added.length) {
        setFresh((f) => new Set([...f, ...added]))
        window.setTimeout(
          () =>
            setFresh((f) => {
              const n = new Set(f)
              added.forEach((id) => n.delete(id))
              return n
            }),
          2500,
        )
      }
    }
    seen.current = ids
  }, [data])

  // Every time a new friend lights a candle: relight them all, show the greeting and clap.
  useEffect(() => {
    if (!data || !isOwner) return
    const friends = data.candles.filter((c) => !c.isOwner).length
    const key = `celebrated-${slug}`
    if (friends <= Number(localStorage.getItem(key) ?? 0)) return
    localStorage.setItem(key, String(friends))
    setBlown(false)
    setCelebrate(true)
    void cheer() // if the browser blocks sound, it plays on the first tap
  }, [data, isOwner, slug])

  useEffect(
    () => () => {
      request.current++
      stopRef.current?.()
      holdMusic('wish', false)
    },
    [],
  )

  const stopAudio = useCallback(() => {
    request.current++
    stopRef.current?.()
    stopRef.current = null
    setPlaying(null)
    holdMusic('wish', false)
  }, [])

  async function onCandleClick(candle: CakeCandle) {
    sfx.pop()
    if (candle.id === 'draft') return
    if (isOwner && candle.hasAudio && ownerKey) {
      stopAudio()
      setNote(null)
      setPlaying({ id: candle.id, name: candle.name })
      holdMusic('wish', true)
      const mine = request.current
      const isCurrent = () => request.current === mine
      try {
        const res = await fetch(`/api/cakes/${slug}/candles/${candle.id}/audio`, {
          headers: { 'x-owner-key': ownerKey },
        })
        if (!res.ok) throw new Error('audio')
        const blob = await res.blob()
        if (!isCurrent()) return
        const stop = await playWish(blob, () => isCurrent() && stopAudio(), isCurrent)
        if (!isCurrent()) return stop?.()
        stopRef.current = stop
      } catch {
        if (!isCurrent()) return
        stopAudio()
        setNote('Could not play that wish. Try again.')
      }
    } else {
      stopAudio()
      setNote(candle.isOwner ? `${candle.name}'s candle` : `${candle.name} lit this candle`)
    }
  }

  const serverCandles: CakeCandle[] = useMemo(
    () => (data?.candles ?? []).map((c) => ({ ...c, fresh: fresh.has(c.id) })),
    [data, fresh],
  )

  const draft: CakeCandle[] = useMemo(() => {
    const n = fName.replace(/\s+/g, ' ').trim()
    return !isOwner && n && fDesign >= 0 && !hasWished
      ? [{ id: 'draft', name: n, design: fDesign, isOwner: false, lit: false }]
      : []
  }, [fName, fDesign, isOwner, hasWished])

  const candles = [...serverCandles, ...draft]
  const full = (data?.candles.length ?? 0) >= MAX_CANDLES
  const decor = data?.decor ?? DEFAULT_DECOR
  const shareUrl = origin ? `${process.env.NEXT_PUBLIC_SITE_URL || origin}/cake/${slug}` : ''

  async function sendWish() {
    setSending(true)
    setFormError(null)
    sfx.click()
    try {
      const res = await fetch(`/api/cakes/${slug}/candles`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: fName.trim(), design: fDesign, audio: fAudio }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error ?? 'Could not light your candle')
      markWished(slug)
      await mutate()
      sfx.light()
      setFName('')
      setFDesign(-1)
      setFAudio(null)
    } catch (e) {
      sfx.error()
      setFormError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setSending(false)
    }
  }

  async function patch(body: Record<string, unknown>) {
    if (!ownerKey) return
    setOwnerError(null)
    const res = await fetch(`/api/cakes/${slug}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-owner-key': ownerKey },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const b = await res.json().catch(() => ({}))
      setOwnerError(b.error ?? 'Could not save that change')
      sfx.error()
      return
    }
    await mutate()
  }

  function setDecor(next: Decor) {
    sfx.select()
    if (data) void mutate({ ...data, decor: next }, { revalidate: false })
    void patch({ decor: next })
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      sfx.success()
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setOwnerError('Copy failed. Select the link and copy it by hand.')
    }
  }

  if (error && !data) {
    return (
      <PartyShell decor={DEFAULT_DECOR}>
        <PartyTitle subtitle={error.message === 'not-found' ? 'this cake has not been baked' : 'the oven is acting up'} />
        <HatFace />
        <Link href="/" className="chunky mt-8" onClick={() => sfx.click()}>
          Bake your own cake
        </Link>
      </PartyShell>
    )
  }

  if (!data) {
    return (
      <PartyShell decor={DEFAULT_DECOR}>
        <PartyTitle subtitle="warming up the oven..." />
        <HatFace />
      </PartyShell>
    )
  }

  const subtitle = isOwner ? `${data.ownerName}, your cake is ready` : `make a wish for ${data.ownerName}`

  return (
    <PartyShell decor={decor}>
      <PartyTitle subtitle={subtitle} />
      <HatFace photoUrl={data.photoUrl} />

      <div className="mt-2 w-full max-w-md">
        {(blown || celebrate) && (
          <p role="status" className="sticker-card pop-in mx-auto w-fit !bg-accent px-5 py-2 text-center text-3xl font-bold">
            Happy Birthday, little human!
          </p>
        )}
        <CakeArt
          config={data.config}
          candles={candles}
          blown={blown}
          onCandleClick={onCandleClick}
          showAudioBadge={isOwner}
          activeId={playing?.id ?? null}
          label={`${data.ownerName}'s birthday cake with ${data.candles.length} candles`}
        />
      </div>

      <div className="min-h-12 w-full text-center" role="status" aria-live="polite">
        {playing && (
          <div className="sticker-card pop-in mx-auto inline-flex items-center gap-3 px-4 py-2">
            <span className="font-extrabold">Wish from {playing.name}</span>
            <button type="button" className="chunky chunky-cream !px-3 !py-1 !text-base" onClick={stopAudio}>
              <Square className="h-4 w-4 fill-current" aria-hidden /> Stop
            </button>
          </div>
        )}
        {!playing && note && <p className="pop-in font-display text-xl">{note}</p>}
        {!playing && !note && isOwner && data.candles.some((c) => c.hasAudio) && (
          <p className="text-sm font-bold text-muted-foreground">Tap a candle with a pink play badge to hear that wish.</p>
        )}
      </div>

      {!isOwner && (
        <section className="sticker-card mt-4 flex w-full flex-col items-center gap-4 p-5" aria-label="Light a candle">
          {hasWished || full ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <h2 className="font-display text-3xl">{hasWished ? 'Your candle is lit!' : `All ${MAX_CANDLES - 1} friend spots are taken`}</h2>
              <Link href="/" className="chunky y2k" onClick={() => sfx.click()}>
                Bake your cake and share with friends
              </Link>
              <p className="text-sm font-bold text-muted-foreground">You can share your cake with only {MAX_CANDLES - 1} friends.</p>
            </div>
          ) : (
            <div key={fStep} className="pop-in flex w-full flex-col items-center gap-4">
              {fStep === 0 && (
                <>
                  <h2 className="font-display text-3xl">Light a candle</h2>
                  <label htmlFor="friend-name" className="sr-only">
                    Your name
                  </label>
                  <input
                    id="friend-name"
                    value={fName}
                    maxLength={MAX_NAME}
                    onChange={(e) => setFName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && fName.trim()) {
                        sfx.click()
                        setFStep(1)
                      }
                    }}
                    placeholder="Your name"
                    className="w-full rounded-full border-[3px] border-foreground bg-background px-5 py-3 text-center text-xl font-extrabold placeholder:text-muted-foreground/70"
                  />
                  <button
                    type="button"
                    className="chunky"
                    disabled={!fName.trim()}
                    onClick={() => {
                      sfx.click()
                      setFStep(1)
                    }}
                  >
                    Next
                  </button>
                </>
              )}
              {fStep === 1 && (
                <>
                  <h2 className="font-display text-3xl">Pick your candle</h2>
                  <OptionGrid label="Candle" options={candleOptions} value={fDesign} onSelect={setFDesign} />
                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="chunky chunky-cream"
                      onClick={() => {
                        sfx.back()
                        setFStep(0)
                      }}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="chunky"
                      disabled={fDesign < 0}
                      onClick={() => {
                        sfx.click()
                        setFStep(2)
                      }}
                    >
                      Next
                    </button>
                  </div>
                </>
              )}
              {fStep === 2 && (
                <>
                  <h2 className="font-display text-3xl">Record your wish</h2>
                  <p className="-mt-2 text-center text-sm text-muted-foreground text-pretty">
                    Only {data.ownerName} can hear it.
                  </p>
                  <WishRecorder value={fAudio} onChange={setFAudio} />
                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="chunky chunky-cream"
                      onClick={() => {
                        sfx.back()
                        setFStep(1)
                      }}
                    >
                      Back
                    </button>
                    <button type="button" className="chunky" disabled={sending || !fAudio} onClick={sendWish}>
                      {sending ? 'Submitting...' : 'Submit my wish'}
                    </button>
                  </div>
                </>
              )}
              {formError && (
                <p role="alert" className="text-center text-sm font-bold text-[#b3304f]">
                  {formError}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {isOwner && !decorated && (
        <section className="sticker-card mt-4 flex w-full flex-col items-center gap-3 p-5">
          <h2 className="font-display text-2xl">Decorate your page</h2>
          <div className="flex flex-wrap justify-center gap-2">
            {['lights', 'bow', 'confetti', 'hearts', 'flowers', 'bunting'].map((x) => {
              const on = x === 'bunting' ? decor.bunting !== 'none' : (decor.extras ?? []).includes(x)
              return (
                <button key={x} type="button" aria-pressed={on} className={`chunky !text-base ${on ? '' : 'chunky-cream'}`}
                  onClick={() => setDecor(x === 'bunting' ? { ...decor, bunting: on ? 'none' : 'b' } : { ...decor, extras: on ? decor.extras!.filter((e) => e !== x) : [...(decor.extras ?? []), x] })}>
                  {x === 'lights' ? 'fairy lights' : x}
                </button>
              )
            })}
          </div>
          <button type="button" className="chunky y2k" onClick={() => { sfx.success(); localStorage.setItem(`decorated-${slug}`, '1'); setDecorated(true) }}>Done, share my cake</button>
          {ownerError && <p role="alert">{ownerError}</p>}
        </section>
      )}

      {isOwner && decorated && (
        <section className="sticker-card mt-4 flex w-full flex-col gap-5 p-5" aria-label="Share">
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-2xl">Share your cake</h2>
            <div role="note" className="rounded-2xl border-[3px] border-foreground bg-accent px-4 py-3 text-center">
              <p className="text-lg font-extrabold">Share this link with only {MAX_CANDLES - 1} friends!</p>
              <p className="text-sm font-bold">{Math.max(0, MAX_CANDLES - data.candles.length)} of {MAX_CANDLES - 1} spots left</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={shareUrl}
                aria-label="Cake link"
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 rounded-full border-[3px] border-foreground bg-background px-4 py-2 text-sm font-bold"
              />
              <button type="button" className="chunky chunky-yellow !px-4 !py-2 !text-base" onClick={() => copy(shareUrl)}>
                {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  className="chunky chunky-blue !px-3 !py-2"
                  aria-label="Share link"
                  onClick={() => {
                    sfx.click()
                    void navigator.share({ title: `${data.ownerName}'s birthday cake`, text: `Light a candle on my cake! Only ${MAX_CANDLES - 1} friends can join.`, url: shareUrl }).catch(() => {})
                  }}
                >
                  <Share2 className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>
          </div>

          {ownerError && (
            <p role="alert" className="text-sm font-bold text-[#b3304f]">
              {ownerError}
            </p>
          )}
        </section>
      )}

      {isOwner && data.candles.length > 1 && !blown && (
        <BlowButton
          count={data.candles.length}
          onBlown={() => {
            setBlown(true)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}
    </PartyShell>
  )
}
