export function PartyTitle({ subtitle }: { subtitle: string }) {
  return (
    <header className="flex flex-col items-center text-center">
      <h1 className="heading-outline flex flex-col items-center font-bold text-6xl leading-[0.95] sm:text-8xl">
        <span className="text-primary">Happy</span>
        <span className="text-primary">Birthday</span>
      </h1>
      <p className="mt-4 text-pretty font-display font-normal text-2xl text-foreground sm:text-3xl">{subtitle}</p>
    </header>
  )
}
