'use client'

import { useEffect, useRef, useState } from 'react'
import { sfx } from '@/lib/sfx'

const V = 280
const OUT = 480

type Dims = { w: number; h: number }
type Pos = { x: number; y: number }

type FaceBox = { boundingBox: { x: number; y: number; width: number; height: number } }
type FaceDetectorCtor = new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
  detect: (img: CanvasImageSource) => Promise<FaceBox[]>
}

function clampPos(p: Pos, d: Dims, s: number): Pos {
  return {
    x: Math.min(0, Math.max(V - d.w * s, p.x)),
    y: Math.min(0, Math.max(V - d.h * s, p.y)),
  }
}

// Keeps hair (1), face (3) and accessories (5); drops background, neck and body skin (2) and clothes (4).
async function keepHeadOnly(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
  const url = `${base}/vision_bundle.mjs`
  const v = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)
  const seg = await v.ImageSegmenter.createFromOptions(await v.FilesetResolver.forVisionTasks(`${base}/wasm`), {
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite' },
    outputCategoryMask: true,
  })
  // MediaPipe logs routine "INFO:" lines through console.error, which Next.js shows as a crash.
  const logError = console.error
  console.error = (...args: unknown[]) => {
    if (!String(args[0]).startsWith('INFO:')) logError(...args)
  }
  let res
  try {
    res = seg.segment(canvas)
  } finally {
    console.error = logError
  }
  const mask = res.categoryMask
  const cats = mask.getAsUint8Array()
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const category = (x: number, y: number) =>
    cats[Math.floor((y * mask.height) / canvas.height) * mask.width + Math.floor((x * mask.width) / canvas.width)]
  let chin = 0
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) if (category(x, y) === 3) chin = y
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) {
      const c = category(x, y)
      // Below the chin only hair stays.
      const keep = c === 1 || (y <= chin && (c === 3 || c === 5))
      if (!keep) img.data[(y * canvas.width + x) * 4 + 3] = 0
    }
  seg.close()
  let top = 0
  while (top < canvas.height - 1 && !img.data.subarray(top * canvas.width * 4, (top + 1) * canvas.width * 4).some((v, i) => i % 4 === 3 && v > 0)) top++
  canvas.height -= top
  ctx.putImageData(img, 0, -top)
}

export function PhotoCropper({
  file,
  onCancel,
  onDone,
}: {
  file: File
  onCancel: () => void
  onDone: (dataUrl: string) => void
}) {
  const [url, setUrl] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const [dims, setDims] = useState<Dims | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState<Pos>({ x: 0, y: 0 })
  const drag = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null)

  useEffect(() => {
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  const base = dims ? Math.max(V / dims.w, V / dims.h) : 1
  const s = base * zoom

  async function onLoad() {
    const img = imgRef.current
    if (!img) return
    const d = { w: img.naturalWidth, h: img.naturalHeight }
    setDims(d)
    const b = Math.max(V / d.w, V / d.h)
    let nextZoom = 1
    let next = clampPos({ x: (V - d.w * b) / 2, y: -(d.h * b - V) * 0.08 }, d, b)

    const Detector = (window as unknown as { FaceDetector?: FaceDetectorCtor }).FaceDetector
    if (Detector) {
      try {
        const faces = await new Detector({ fastMode: true, maxDetectedFaces: 1 }).detect(img)
        const box = faces[0]?.boundingBox
        if (box) {
          const visible = box.width * 2.4
          const targetS = V / visible
          nextZoom = Math.min(4, Math.max(1, targetS / b))
          const ns = b * nextZoom
          next = clampPos(
            { x: V / 2 - (box.x + box.width / 2) * ns, y: V / 2 - (box.y + box.height * 0.65) * ns },
            d,
            ns,
          )
        }
      } catch {
        // detection is a nicety; manual framing still works
      }
    }
    setZoom(nextZoom)
    setPos(next)
  }

  function changeZoom(z: number) {
    if (!dims) return
    const cx = (V / 2 - pos.x) / s
    const cy = (V / 2 - pos.y) / s
    const ns = base * z
    setZoom(z)
    setPos(clampPos({ x: V / 2 - cx * ns, y: V / 2 - cy * ns }, dims, ns))
  }

  async function confirm() {
    const img = imgRef.current
    if (!img || !dims) return
    const canvas = document.createElement('canvas')
    canvas.width = OUT
    canvas.height = OUT
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, -pos.x / s, -pos.y / s, V / s, V / s, 0, 0, OUT, OUT)
    setBusy(true)
    try {
      await keepHeadOnly(canvas, ctx)
    } catch {
      setBusy(false)
      setFailed(true)
      return
    }
    sfx.success()
    onDone(canvas.toDataURL('image/webp', 0.86))
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Frame your photo"
    >
      <div className="sticker-card pop-in flex w-full max-w-sm flex-col items-center gap-4 p-5">
        <h2 className="font-display text-2xl">Frame your face</h2>
        <p className="-mt-2 text-center text-sm text-muted-foreground text-pretty">
          Drag to move and zoom until your face and hair fill the box. The neck and clothes are removed.
        </p>

        <div
          className="relative touch-none overflow-hidden border-4 border-foreground bg-muted"
          style={{ width: V, height: V }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { sx: e.clientX, sy: e.clientY, px: pos.x, py: pos.y }
          }}
          onPointerMove={(e) => {
            const g = drag.current
            if (!g || !dims) return
            setPos(clampPos({ x: g.px + e.clientX - g.sx, y: g.py + e.clientY - g.sy }, dims, s))
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={url}
              alt="Your photo, draggable"
              draggable={false}
              onLoad={onLoad}
              className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
              style={
                dims
                  ? { width: dims.w * s, height: dims.h * s, transform: `translate(${pos.x}px, ${pos.y}px)` }
                  : { opacity: 0 }
              }
            />
          )}
        </div>

        {failed && <p role="alert">Could not cut out the background. Check your connection and try again.</p>}
        <label className="flex w-full items-center gap-3 text-sm font-bold">
          Zoom
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            onChange={(e) => changeZoom(Number(e.target.value))}
            className="h-2 w-full accent-[var(--primary)]"
          />
        </label>

        <div className="flex w-full gap-3">
          <button
            type="button"
            className="chunky chunky-cream flex-1"
            onClick={() => {
              sfx.back()
              onCancel()
            }}
          >
            Cancel
          </button>
          <button type="button" className="chunky flex-1" onClick={confirm} disabled={!dims || busy}>
            {busy ? 'Cutting out...' : 'Use photo'}
          </button>
        </div>
      </div>
    </div>
  )
}
