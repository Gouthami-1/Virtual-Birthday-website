/* eslint-disable @next/next/no-img-element */
export function HatFace({ photoUrl }: { photoUrl?: string | null }) {
  return (
    <div className="mt-4 flex flex-col items-center" aria-label={photoUrl ? 'Birthday person wearing a party hat' : 'Party hat'}>
      <img
        src="/hat.png"
        alt=""
        className="relative z-10 -mb-6 h-auto w-28 -rotate-2 sm:w-36"
        style={{ filter: 'drop-shadow(0 3px 0 rgb(58 63 99 / 0.18))' }}
      />
      {photoUrl && (
        <img
          key={photoUrl}
          src={photoUrl}
          alt="The birthday person"
          className="h-auto w-44 sm:w-56"
        />
      )}
    </div>
  )
}
