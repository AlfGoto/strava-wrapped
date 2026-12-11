export default function Home() {
  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-[-30%] h-80 w-80 rounded-full bg-strava/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-32 right-[-20%] h-72 w-72 rounded-full bg-magenta/35 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-10%] left-[20%] h-64 w-64 rounded-full bg-cyan/25 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-end gap-8 px-5 pb-12 pt-24 sm:justify-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-lime">
          Strava Wrapped
        </p>
        <h1 className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-foreground sm:text-7xl">
          Your year,
          <br />
          <span className="bg-linear-to-r from-strava via-coral to-magenta bg-clip-text text-transparent">
            in motion.
          </span>
        </h1>
        <p className="max-w-sm text-base leading-relaxed text-muted sm:text-lg">
          Drop your Strava export. Get a loud, personal recap — not a
          spreadsheet. Import lands next.
        </p>
      </main>
    </div>
  );
}
