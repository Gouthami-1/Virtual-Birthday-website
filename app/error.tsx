'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-display text-3xl">The oven hiccuped</h1>
      <button type="button" className="chunky" onClick={reset}>
        Try again
      </button>
    </main>
  )
}
