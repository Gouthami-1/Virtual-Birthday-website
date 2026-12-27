'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { sfx } from '@/lib/sfx'

export function ThemeToggle() {
  const [dark, setDark] = useState(false)

  // Remember the visitor's choice.
  useEffect(() => {
    const saved = localStorage.getItem('cake-theme') === 'dark'
    setDark(saved)
    document.documentElement.dataset.theme = saved ? 'dark' : 'light'
  }, [])

  return (
    <button
      type="button"
      className="chunky chunky-blue !px-3 !py-2 !text-lg"
      style={{ position: 'fixed', left: 12, top: 76, zIndex: 50 }}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => {
        const next = !dark
        sfx.select()
        setDark(next)
        localStorage.setItem('cake-theme', next ? 'dark' : 'light')
        document.documentElement.dataset.theme = next ? 'dark' : 'light'
      }}
    >
      {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
      <span className="hidden sm:inline">{dark ? 'Light theme' : 'Dark theme'}</span>
    </button>
  )
}
