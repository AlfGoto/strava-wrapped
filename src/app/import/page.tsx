"use client";

import Link from "next/link";
import type { ChangeEvent, DragEvent } from "react";
import { ExampleDataButton } from "@/features/wrapped/components/ExampleDataButton";
import { formatFileSize } from "@/lib/utils/format-file-size";
import { useImportStore } from "@/stores/import-store";

export default function ImportPage() {
  const status = useImportStore((state) => state.status);
  const file = useImportStore((state) =>
    state.status === "selected" ? state.file : undefined,
  );
  const message = useImportStore((state) =>
    state.status === "error" ? state.message : undefined,
  );
  const selectFile = useImportStore((state) => state.selectFile);
  const reset = useImportStore((state) => state.reset);

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.currentTarget.files?.item(0);
    event.currentTarget.value = "";
    if (next) {
      selectFile(next);
    }
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const next = event.dataTransfer.files.item(0);
    if (next) {
      selectFile(next);
    }
  };

  const preventBrowserFileOpen = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  return (
    <div
      className="relative flex min-h-full flex-1 flex-col overflow-hidden"
      onDragOver={preventBrowserFileOpen}
      onDrop={preventBrowserFileOpen}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 right-[-25%] h-72 w-72 rounded-full bg-magenta/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-[-20%] h-64 w-64 rounded-full bg-cyan/20 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col gap-8 px-5 py-10 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-3">
          <Link
            href="/"
            className="w-fit text-xs font-semibold uppercase tracking-[0.28em] text-lime focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            Strava Wrapped
          </Link>
          <h1 className="text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl">
            Drop the{" "}
            <span className="bg-linear-to-r from-strava via-coral to-magenta bg-clip-text text-transparent">
              zip.
            </span>
          </h1>
          <p className="text-base leading-relaxed text-muted">
            One archive. Your whole Strava history. Analysis stays in this tab.
          </p>
        </div>

        <ol className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/80 p-5 text-sm leading-relaxed text-muted">
          <li>
            <span className="font-semibold text-foreground">1. </span>
            On the <span className="text-foreground">strava.com</span> website
            — not in the Strava mobile app: Settings → My Account → Download
            your account → Get Started → Request download.
          </li>
          <li>
            <span className="font-semibold text-foreground">2. </span>
            The email with the download link can take a few hours. When it
            arrives, download the archive.
          </li>
          <li>
            <span className="font-semibold text-foreground">3. </span>
            Drop the <span className="text-foreground">.zip</span> here as-is
            — do not unzip it.
          </li>
        </ol>

        <p className="rounded-2xl border border-lime/40 bg-surface/80 p-5 text-sm leading-relaxed text-muted">
          <span className="font-semibold text-lime">Private by default. </span>
          Processed in your browser. No server. No upload. Nothing is stored
          in localStorage, IndexedDB, or cookies.
        </p>

        <label
          htmlFor="strava-export"
          onDrop={onDrop}
          onDragOver={(event) => {
            event.preventDefault();
          }}
          className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-8 text-center transition hover:border-strava focus-within:border-lime"
        >
          <input
            id="strava-export"
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            className="sr-only"
            onChange={onFileInputChange}
          />
          {status === "idle" ? (
            <>
              <p className="text-lg font-semibold text-foreground">
                Drop your Strava .zip
              </p>
              <p className="text-sm text-muted">
                Or tap to pick a file. Keyboard: focus, then Enter.
              </p>
            </>
          ) : null}
          {file ? (
            <>
              <p className="text-lg font-semibold text-foreground">
                {file.name}
              </p>
              <p className="text-sm text-muted">{formatFileSize(file.size)}</p>
              <p className="text-sm text-muted">Tap to choose another file.</p>
            </>
          ) : null}
          {status === "error" ? (
            <p className="text-lg font-semibold text-magenta">{message}</p>
          ) : null}
        </label>

        {file ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-cyan">
              ZIP analysis lands in the next step. Nothing is parsed yet.
            </p>
            <button
              type="button"
              className="min-h-11 w-fit rounded-full border border-line px-5 text-sm font-semibold text-foreground hover:border-magenta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
              onClick={reset}
            >
              Remove file
            </button>
          </div>
        ) : null}

        <ExampleDataButton className="w-fit text-left text-sm text-muted underline decoration-line underline-offset-4 transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime" />
      </main>
    </div>
  );
}
