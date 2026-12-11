import Link from "next/link";
import { ExampleDataButton } from "./ExampleDataButton";

export function EmptyWrapped() {
  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute top-10 right-[-25%] h-72 w-72 rounded-full bg-magenta/25 blur-3xl"
      />
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-end gap-6 px-5 pb-12 pt-24 sm:justify-center">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-lime">
          All-time recap
        </p>
        <h1 className="text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl">
          No archive in this tab yet.
        </h1>
        <p className="max-w-sm text-base leading-relaxed text-muted">
          Import your Strava export to play the recap. Nothing is stored in
          the browser after you leave.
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
