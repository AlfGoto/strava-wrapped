import Link from "next/link";
import { ExampleDataButton } from "@/features/wrapped/components/ExampleDataButton";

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
        <h1 className="text-5xl font-extrabold leading-[0.95] tracking-tight text-foreground sm:text-7xl">
          Your all-time,
          <br />
          <span className="bg-linear-to-r from-strava via-coral to-magenta bg-clip-text text-transparent">
            in motion.
          </span>
        </h1>
        <p className="max-w-sm text-base leading-relaxed text-muted sm:text-lg">
          Habits. Records. The streets and territories you keep coming back
          to. A loud, personal recap — not an analytics dashboard.
        </p>
        <p className="max-w-sm text-sm leading-relaxed text-muted">
          100% local. Your export never leaves this browser. No server
          upload. No accounts. Nothing saved in localStorage, IndexedDB, or
          cookies.
        </p>
        <Link
          href="/import"
          className="inline-flex min-h-12 w-fit items-center justify-center rounded-full bg-strava px-7 text-sm font-semibold text-foreground shadow-[0_0_40px_color-mix(in_srgb,var(--color-strava)_45%,transparent)] transition hover:bg-coral focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          Import your export
        </Link>
        <ExampleDataButton className="w-fit text-left text-sm text-muted underline decoration-line underline-offset-4 transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime" />
      </main>
    </div>
  );
}
