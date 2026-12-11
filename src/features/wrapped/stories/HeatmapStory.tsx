"use client";

import { useMemo, useState } from "react";
import { StoryMap, type StoryMapTrack } from "@/features/wrapped/components/StoryMap";
import { formatDistanceKm, pluralize } from "@/features/wrapped/format";
import { haversineKm, type GeoBounds, type GeographyRegion, type LatLon } from "@/features/geography";
import type { WrappedSummary } from "@/lib/types/wrapped";

type Focus = { kind: "home" } | { kind: "all" } | { kind: "region"; id: string };

function boundsFor(
  summary: NonNullable<WrappedSummary["geography"]>,
  focus: Focus,
): GeoBounds {
  if (focus.kind === "all") {
    return summary.bounds;
  }
  if (focus.kind === "home") {
    return summary.home.bounds;
  }
  for (const region of summary.regions) {
    if (region.id === focus.id) {
      return region.bounds;
    }
  }
  return summary.home.bounds;
}

export function HeatmapStory({ summary }: { summary: WrappedSummary }) {
  const geography = summary.geography;
  const [focus, setFocus] = useState<Focus>({ kind: "home" });
  const tracks = useMemo<StoryMapTrack[]>(() => {
    if (geography === undefined) {
      return [];
    }
    return geography.tracks.map((track) => ({
      activityId: track.activityId,
      points: track.points,
      tone: "heat",
    }));
  }, [geography]);

  if (geography === undefined) {
    return null;
  }

  const selected = boundsFor(geography, focus);
  const farthest = formatDistanceKm(geography.farthestActivity.distanceKm * 1000);

  return (
    <article className="flex h-full min-h-0 flex-col gap-2 overflow-hidden px-4 pb-3 pt-2 sm:gap-4 sm:px-8 sm:pb-8 sm:pt-4">
      <div className="shrink-0">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-strava">
          Territories
        </p>
        <h2 className="text-[1.55rem] font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
          Close to home.
        </h2>
      </div>
      <dl className="grid shrink-0 grid-cols-2 gap-2">
        <div className="rounded-2xl border border-line bg-surface/70 px-3 py-2">
          <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
            Regions
          </dt>
          <dd className="text-lg font-extrabold leading-none text-lime">
            {pluralize(geography.regionCount, "region", "regions")}
          </dd>
        </div>
        <div className="rounded-2xl border border-line bg-surface/70 px-3 py-2">
          <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
            Farthest from home
          </dt>
          <dd className="text-lg font-extrabold leading-none text-magenta">{farthest}</dd>
        </div>
      </dl>
      <div
        data-story-interactive
        className="min-h-0 flex-1"
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        onPointerMove={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <StoryMap tracks={tracks} bounds={selected} />
      </div>
      <div className="flex shrink-0 gap-1.5 overflow-hidden">
        <RegionPill
          label="Home"
          pressed={focus.kind === "home"}
          onClick={() => setFocus({ kind: "home" })}
        />
        {geography.regions.slice(0, 3).map((region) => (
          <RegionPill
            key={region.id}
            label={regionPillLabel(geography.home.center, region)}
            pressed={focus.kind === "region" && focus.id === region.id}
            onClick={() => setFocus({ kind: "region", id: region.id })}
          />
        ))}
        <RegionPill
          label="All"
          pressed={focus.kind === "all"}
          onClick={() => setFocus({ kind: "all" })}
        />
      </div>
    </article>
  );
}

function regionPillLabel(home: LatLon, region: GeographyRegion): string {
  const km = Math.max(1, Math.round(haversineKm(home, region.center)));
  const lat = region.center.lat - home.lat;
  const lon = region.center.lon - home.lon;
  const absLat = Math.abs(lat);
  const absLon = Math.abs(lon);
  let heading = "N";
  if (absLat >= absLon * 2) {
    heading = lat >= 0 ? "N" : "S";
  } else if (absLon >= absLat * 2) {
    heading = lon >= 0 ? "E" : "W";
  } else if (lat >= 0) {
    heading = lon >= 0 ? "NE" : "NW";
  } else {
    heading = lon >= 0 ? "SE" : "SW";
  }
  return `${heading} · ${km} km`;
}

function RegionPill({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-w-0 flex-1 truncate rounded-full border px-2 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${
        pressed
          ? "border-lime bg-lime/15 text-lime"
          : "border-line bg-surface/60 text-muted"
      }`}
    >
      {label}
    </button>
  );
}
