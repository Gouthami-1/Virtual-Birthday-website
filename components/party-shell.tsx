'use client'

import { FairyLights, PageDecor } from './page-decor'
import { BACKGROUNDS, type Decor } from '@/lib/cake-options'
import { SoundToggle } from './sound-toggle'
import { ThemeToggle } from './theme-toggle'

// left %, top %, size, tilt: placed by hand so they never form a pattern
const STARS = [
  [7,3,22,-12],[27,6,13,20],[70,4,16,-8],[90,6,12,25],[81,9,24,18],[15,11,14,-22],[63,15,13,-25],[35,17,10,12],
  [19,21,19,30],[93,19,16,-15],[5,27,12,8],[79,27,11,-30],[90,33,26,8],[25,36,11,-10],[4,40,21,-20],[71,42,13,22],
  [12,47,13,35],[94,45,15,-6],[77,52,18,35],[28,55,10,-28],[6,57,17,10],[88,61,12,28],[13,66,27,14],[68,66,11,-18],
  [92,69,20,-30],[22,73,12,24],[80,76,13,6],[5,79,15,-14],[31,83,17,5],[57,80,11,-24],[93,82,14,32],[69,87,23,-8],
  [14,89,12,-32],[44,91,13,16],[6,94,19,22],[86,94,16,-20],[27,97,11,8],[52,96,21,-18],[75,98,12,26],
]
const STAR_COLORS = ['#f5c94a', '#f48fb1', '#f5c94a', '#8fb8e8']



export function PartyShell({ decor, children }: { decor: Decor; children: React.ReactNode }) {
  const bg = BACKGROUNDS[decor.bg] ?? BACKGROUNDS[0]

  return (
    <div className="party-bg relative min-h-dvh overflow-clip transition-[background] duration-500" style={{ background: bg.css }}>
      {STARS.map(([x, y, size, turn], i) => (
        <svg key={i} aria-hidden viewBox="0 0 40 40" className="pointer-events-none absolute"
          style={{ left: `${x}%`, top: `${y}%`, width: size, rotate: `${turn}deg` }}
          fill={STAR_COLORS[i % 4]} stroke={STAR_COLORS[i % 4]} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M20 3 L25 14.5 L37 16 L28 24.5 L31 36 L20 30 L9 37 L12 24.5 L3 15 L15.5 14.5 Z" />
        </svg>
      ))}

      {decor.extras?.includes('lights') && <FairyLights />}

      {decor.bunting !== 'none' && ['left-2 rotate-6', 'right-2 -rotate-6 -scale-x-100'].map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p} src="/bunting-b.png" alt="" className={`pointer-events-none absolute h-auto w-28 sm:w-44 ${decor.extras?.includes('lights') ? 'top-14' : 'top-4'} ${p}`} />
      ))}

      <div aria-hidden className="pointer-events-none absolute -left-4 top-32 z-0 w-16 sm:left-[3%] sm:top-36 sm:w-44 lg:w-52">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/balloons-two.png" alt="" className="float-y h-auto w-full" style={{ ['--tilt' as string]: '3deg' }} />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-4 top-40 z-0 w-16 -scale-x-100 sm:right-[3%] sm:top-44 sm:w-44 lg:w-52"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/balloons-two.png"
          alt=""
          className="float-y h-auto w-full"
          style={{ ['--tilt' as string]: '-3deg', animationDelay: '-2.5s' }}
        />
      </div>

      <SoundToggle />
      <ThemeToggle />
      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center px-4 pb-24 pt-24 sm:pt-32">
        <PageDecor extras={decor.extras ?? []} />
        {children}
      </main>
    </div>
  )
}
