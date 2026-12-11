"use client";

import { toBlob } from "html-to-image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  RECAP_EXPORT_ERROR,
  deliverRecapPng,
  downloadRecapFile,
  recapCaptureOptions,
  recapShareSupport,
} from "@/features/wrapped/export-recap";
import {
  formatCoveredPeriod,
  formatDistanceKm,
  formatElevationM,
  formatMovingTime,
  formatSportLabel,
  pluralize,
} from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function RecapStory({
  summary,
  onReplay,
}: {
  summary: WrappedSummary;
  onReplay: () => void;
}) {
  const totals = summary.totals;
  const favorite = summary.sports[0];
  const personality = summary.insights[0];
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | undefined>(undefined);

  async function onExport() {
    const node = cardRef.current;
    if (node === null) {
      setExportError(RECAP_EXPORT_ERROR);
      return;
    }
    setExporting(true);
    setExportError(undefined);
    try {
      const blob = await toBlob(node, recapCaptureOptions());
      if (blob === null) {
        setExportError(RECAP_EXPORT_ERROR);
        return;
      }
      await deliverRecapPng(
        blob,
        recapShareSupport(
          typeof navigator === "undefined" ? undefined : navigator,
        ),
        downloadRecapFile,
      );
    } catch {
      setExportError(RECAP_EXPORT_ERROR);
    } finally {
      setExporting(false);
    }
  }

  return (
    <article className="flex h-full min-h-0 flex-col justify-center gap-4 overflow-hidden px-5 pb-5 pt-3 sm:px-8 sm:pb-10 sm:pt-4">
      <div
        ref={cardRef}
        data-recap-card
        className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-[1.75rem] border border-line bg-linear-to-br from-surface via-background to-[#2a1230] p-5 shadow-[0_0_80px_color-mix(in_srgb,var(--color-strava)_16%,transparent)]"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-strava">
            Final recap
          </p>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-lime">
            All-time
          </p>
        </div>
        <p className="text-xs text-muted">
          {formatCoveredPeriod(totals.firstLocalDateKey, totals.lastLocalDateKey)}
        </p>
        <div>
          <p className="text-4xl font-extrabold leading-none tracking-tight text-foreground">
            {pluralize(totals.activityCount, "activity", "activities")}
          </p>
          <p className="mt-2 text-sm font-semibold text-muted">on the record</p>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          <RecapStat
            label="Distance"
            value={
              totals.distanceMeters === undefined
                ? "—"
                : formatDistanceKm(totals.distanceMeters)
            }
          />
          <RecapStat
            label="Time"
            value={
              totals.movingTimeSeconds === undefined
                ? "—"
                : formatMovingTime(totals.movingTimeSeconds)
            }
          />
          <RecapStat
            label="Climb"
            value={
              totals.elevationGainMeters === undefined
                ? "—"
                : formatElevationM(totals.elevationGainMeters)
            }
          />
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <p className="rounded-full bg-strava px-3 py-1 text-xs font-bold text-background">
            {favorite
              ? `No. 1 · ${formatSportLabel(favorite.sportType)}`
              : "No favorite sport"}
          </p>
          <p className="rounded-full border border-lime/50 px-3 py-1 text-xs font-bold text-lime">
            {personality ? personality.title : "No personality badge"}
          </p>
        </div>
      </div>
      <div
        data-story-interactive
        className="mx-auto flex w-full max-w-md flex-col gap-3"
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          data-story-interactive
          disabled={exporting}
          onClick={onExport}
          className="rounded-full bg-lime px-4 py-3 text-sm font-bold text-background transition disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          {exporting ? "Exporting…" : "Save as PNG"}
        </button>
        {exportError === undefined ? null : (
          <p role="status" className="text-center text-xs text-muted">
            {exportError}
          </p>
        )}
        <div className="flex items-center justify-center gap-5">
          <button
            type="button"
            data-story-interactive
            onClick={onReplay}
            className="text-sm text-muted underline decoration-line underline-offset-4 transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            Replay
          </button>
          <Link
            href="/import"
            data-story-interactive
            className="text-sm text-muted underline decoration-line underline-offset-4 transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            Import your archive
          </Link>
        </div>
      </div>
    </article>
  );
}

function RecapStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-extrabold text-foreground">{value}</dd>
    </div>
  );
}
