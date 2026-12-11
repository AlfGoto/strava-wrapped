"use client";

import { useMemo } from "react";
import { StoryMap, type StoryMapTrack } from "@/features/wrapped/components/StoryMap";
import { formatDistanceKm, pluralize } from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function SignatureRouteStory({ summary }: { summary: WrappedSummary }) {
  const geography = summary.geography;
  const tracks = useMemo<StoryMapTrack[]>(() => {
    if (geography === undefined) {
      return [];
    }
    const route = geography.signatureRoute;
    const repeated = new Set(route === undefined ? [] : route.activityIds);
    return geography.tracks.map((track) => ({
      activityId: track.activityId,
      points: track.points,
      tone: route !== undefined && repeated.has(track.activityId) ? "hot" : "dim",
    }));
  }, [geography]);

  if (geography === undefined) {
    return null;
  }

  const route = geography.signatureRoute;
  const place = geography.favoritePlace;
  const hasSignature = route !== undefined && route.passCount >= 2;

  return (
    <article className="flex h-full min-h-0 flex-col gap-2 overflow-hidden px-4 pb-3 pt-2 sm:gap-4 sm:px-8 sm:pb-8 sm:pt-4">
      <div className="shrink-0">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-magenta">
          {hasSignature ? "Signature route" : "Favorite place"}
        </p>
        <h2 className="text-[1.55rem] font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
          {hasSignature ? "Again and again." : "This place."}
        </h2>
      </div>
      <div
        data-story-interactive
        className="min-h-0 flex-1"
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        onPointerMove={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <StoryMap
          tracks={tracks}
          bounds={geography.home.bounds}
          marker={{ lat: place.lat, lon: place.lon }}
        />
      </div>
      {hasSignature && route !== undefined ? (
        <dl className="grid shrink-0 grid-cols-3 gap-2">
          <div className="min-w-0 rounded-2xl border border-line bg-surface/70 px-2.5 py-2">
            <dt className="truncate text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted">
              Repeated
            </dt>
            <dd className="truncate text-lg font-extrabold leading-none text-lime">
              {pluralize(route.passCount, "time")}
            </dd>
          </div>
          <div className="min-w-0 rounded-2xl border border-line bg-surface/70 px-2.5 py-2">
            <dt className="truncate text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted">
              Distance
            </dt>
            <dd className="truncate text-lg font-extrabold leading-none text-foreground">
              {formatDistanceKm(route.typicalDistanceMeters)}
            </dd>
          </div>
          <div className="min-w-0 rounded-2xl border border-line bg-surface/70 px-2.5 py-2">
            <dt className="truncate text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted">
              Favorite spot
            </dt>
            <dd className="truncate text-lg font-extrabold leading-none text-magenta">
              {pluralize(place.passCount, "pass", "passes")}
            </dd>
          </div>
        </dl>
      ) : (
        <dl className="grid shrink-0 grid-cols-1 gap-2">
          <div className="min-w-0 rounded-2xl border border-line bg-surface/70 px-2.5 py-2">
            <dt className="truncate text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted">
              Favorite spot
            </dt>
            <dd className="truncate text-lg font-extrabold leading-none text-magenta">
              {pluralize(place.passCount, "pass", "passes")}
            </dd>
          </div>
        </dl>
      )}
    </article>
  );
}
