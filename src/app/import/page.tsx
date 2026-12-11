"use client";

import Link from "next/link";
import type { ChangeEvent, DragEvent } from "react";
import { formatFileSize } from "@/features/importer/validate-archive-file";
import { useImportStore } from "@/stores/import-store";

export default function ImportPage() {
  const status = useImportStore((state) => state.status);
  const file = useImportStore((state) => state.file);
  const progress = useImportStore((state) => state.progress);
  const error = useImportStore((state) => state.error);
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

  const onDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
  };

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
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
            One archive. Your whole year. Analysis stays in this tab.
          </p>
        </div>

        <ol className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/80 p-5 text-sm leading-relaxed text-muted">
          <li>
            <span className="font-semibold text-foreground">1. </span>
            Strava: Settings → My Account → Download your account → Get
            Started → Request download.
          </li>
          <li>
            <span className="font-semibold text-foreground">2. </span>
            When the email lands, download the archive.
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
          onDragOver={onDragOver}
          className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-8 text-center transition hover:border-strava focus-within:border-lime"
        >
          <input
            id="strava-export"
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            className="sr-only"
            disabled={status === "processing"}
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
          {status === "selected" && file ? (
            <>
              <p className="text-lg font-semibold text-foreground">
                {file.name}
              </p>
              <p className="text-sm text-muted">{formatFileSize(file.size)}</p>
              <p className="text-sm text-muted">Tap to choose another file.</p>
            </>
          ) : null}
          {status === "processing" ? (
            <div className="flex w-full max-w-xs flex-col gap-3">
              <p className="text-lg font-semibold text-foreground">
                Reading your export…
              </p>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label="Import progress"
                className="h-2 overflow-hidden rounded-full bg-line"
              >
                <div
                  className="h-full rounded-full bg-linear-to-r from-strava to-lime"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-sm text-muted">{progress}%</p>
            </div>
          ) : null}
          {status === "error" ? (
            <>
              <p className="text-lg font-semibold text-magenta">
                {error ?? "Something went wrong with that file."}
              </p>
              <p className="text-sm text-muted">
                Choose a non-empty Strava export .zip.
              </p>
            </>
          ) : null}
        </label>

        {status === "selected" && file ? (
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
      </main>
    </div>
  );
}
