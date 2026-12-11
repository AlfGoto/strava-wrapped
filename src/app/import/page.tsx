"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ChangeEvent, type DragEvent } from "react";
import { runImportWorker } from "@/features/importer/run-import-worker";
import { formatFileSize } from "@/lib/utils/format-file-size";
import { useImportStore } from "@/stores/import-store";
import { useWrappedStore } from "@/stores/wrapped-store";

export default function ImportPage() {
  const router = useRouter();
  const status = useImportStore((state) => state.status);
  const file = useImportStore((state) =>
    state.status === "selected" ? state.file : undefined,
  );
  const message = useImportStore((state) =>
    state.status === "error" || state.status === "processing" ? state.message : undefined,
  );
  const percent = useImportStore((state) =>
    state.status === "processing" ? state.percent : 0,
  );
  const selectFile = useImportStore((state) => state.selectFile);
  const reset = useImportStore((state) => state.reset);
  const beginProcessing = useImportStore((state) => state.beginProcessing);
  const reportProgress = useImportStore((state) => state.reportProgress);
  const fail = useImportStore((state) => state.fail);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
      reset();
    };
  }, [reset]);

  const stopRun = () => {
    cancelRef.current?.();
    cancelRef.current = null;
  };

  const selectArchive = (next: File) => {
    stopRun();
    selectFile(next);
  };

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.currentTarget.files?.item(0);
    event.currentTarget.value = "";
    if (next) {
      selectArchive(next);
    }
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const next = event.dataTransfer.files.item(0);
    if (next) {
      selectArchive(next);
    }
  };

  const preventBrowserFileOpen = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const onGenerate = () => {
    const state = useImportStore.getState();
    if (state.status !== "selected") {
      return;
    }
    void state.file.arrayBuffer().then(
      (bytes) => {
        const current = useImportStore.getState();
        if (current.status !== "selected" || current.file !== state.file) {
          return;
        }
        beginProcessing();
        cancelRef.current = runImportWorker(bytes, {
          onProgress: reportProgress,
          onDone: (result) => {
            cancelRef.current = null;
            useWrappedStore.getState().setSummary(result.summary);
            reset();
            router.push("/wrapped");
          },
          onError: (errorMessage) => {
            cancelRef.current = null;
            fail(errorMessage);
          },
        }).cancel;
      },
      () => {
        const current = useImportStore.getState();
        if (current.status !== "selected" || current.file !== state.file) {
          return;
        }
        fail("This zip could not be read.");
      },
    );
  };

  return (
    <div
      className="relative flex min-h-dvh flex-col overflow-x-hidden bg-background sm:bg-[#0f0c18]"
      onDragOver={preventBrowserFileOpen}
      onDrop={preventBrowserFileOpen}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-16 right-[-25%] h-72 w-72 rounded-full bg-magenta/30 blur-3xl" />
        <div className="absolute bottom-0 left-[-20%] h-64 w-64 rounded-full bg-cyan/20 blur-3xl" />
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-start gap-3 px-5 py-4 sm:justify-center sm:gap-8 sm:px-8 sm:py-12">
        <div className="flex flex-col gap-2 sm:gap-3">
          <Link
            href="/"
            className="w-fit text-xs font-semibold uppercase tracking-[0.28em] text-lime focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            Strava Wrapped
          </Link>
          <h1 className="text-3xl font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
            Drop the{" "}
            <span className="bg-linear-to-r from-strava via-coral to-magenta bg-clip-text text-transparent">
              zip.
            </span>
          </h1>
          <p className="text-sm leading-relaxed text-muted sm:text-base">
            One archive. Your whole Strava history. Analysis stays in this tab.
          </p>
        </div>

        <ol className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface/80 p-4 text-sm leading-relaxed text-muted sm:gap-3 sm:p-5">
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

        <p className="rounded-2xl border border-lime/40 bg-surface/80 p-4 text-sm leading-relaxed text-muted sm:p-5">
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
          className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-6 text-center transition hover:border-strava focus-within:border-lime sm:min-h-44 sm:py-8"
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
              <p className="text-lg font-semibold text-foreground">{file.name}</p>
              <p className="text-sm text-muted">{formatFileSize(file.size)}</p>
              <p className="text-sm text-muted">Tap to choose another file.</p>
            </>
          ) : null}
          {status === "processing" ? (
            <>
              <p className="text-lg font-semibold text-foreground">{message}</p>
              <div
                className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={message}
              >
                <div
                  className="h-full rounded-full bg-strava"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="text-sm text-muted">{percent}%</p>
            </>
          ) : null}
          {status === "error" ? (
            <p className="text-lg font-semibold text-magenta">{message}</p>
          ) : null}
        </label>

        {file ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className="inline-flex min-h-12 w-fit items-center justify-center rounded-full bg-strava px-7 text-sm font-semibold text-foreground shadow-[0_0_40px_color-mix(in_srgb,var(--color-strava)_45%,transparent)] transition hover:bg-coral focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
              onClick={onGenerate}
            >
              Generate my Wrapped
            </button>
            <button
              type="button"
              className="min-h-11 w-fit rounded-full border border-line px-5 text-sm font-semibold text-foreground hover:border-magenta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
              onClick={() => {
                stopRun();
                reset();
              }}
            >
              Remove file
            </button>
          </div>
        ) : null}

        {status === "processing" ? (
          <button
            type="button"
            className="min-h-11 w-fit rounded-full border border-line px-5 text-sm font-semibold text-foreground hover:border-magenta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
            onClick={() => {
              stopRun();
              reset();
            }}
          >
            Cancel
          </button>
        ) : null}
      </main>
    </div>
  );
}
