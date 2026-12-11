"use client";

import { useReducedMotion } from "framer-motion";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { ErrorEvent as MapErrorEvent, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { GeoBounds, LatLon } from "@/features/geography";
import "maplibre-gl/dist/maplibre-gl.css";

type TrackTone = "heat" | "dim" | "hot";

export type StoryMapTrack = {
  activityId: string;
  points: LatLon[];
  tone: TrackTone;
};

const LINE_STYLE: Record<TrackTone, { color: string; width: number; opacity: number }> = {
  heat: { color: "#fc4c02", width: 2.25, opacity: 0.9 },
  dim: { color: "#8d8798", width: 1.4, opacity: 0.38 },
  hot: { color: "#c8f542", width: 4, opacity: 1 },
};

let webglSupported: boolean | undefined;

function canUseWebGL(): boolean {
  if (webglSupported !== undefined) {
    return webglSupported;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    webglSupported = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return webglSupported;
  } catch {
    webglSupported = false;
    return false;
  }
}

function project(point: LatLon, bounds: GeoBounds): { x: number; y: number } {
  const lonSpan = Math.max(bounds.east - bounds.west, 0.01);
  const latSpan = Math.max(bounds.north - bounds.south, 0.01);
  return {
    x: ((point.lon - bounds.west) / lonSpan) * 100,
    y: ((bounds.north - point.lat) / latSpan) * 100,
  };
}

function lngLatBounds(bounds: GeoBounds): [[number, number], [number, number]] {
  const latSpan = Math.max(bounds.north - bounds.south, 0.012);
  const lonSpan = Math.max(bounds.east - bounds.west, 0.012);
  const midLat = (bounds.north + bounds.south) / 2;
  const midLon = (bounds.east + bounds.west) / 2;
  const latPad = latSpan * 0.18;
  const lonPad = lonSpan * 0.18;
  return [
    [midLon - lonSpan / 2 - lonPad, midLat - latSpan / 2 - latPad],
    [midLon + lonSpan / 2 + lonPad, midLat + latSpan / 2 + latPad],
  ];
}

function lineCollection(
  tracks: readonly StoryMapTrack[],
  tone: TrackTone,
): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];
  for (const track of tracks) {
    if (track.tone !== tone || track.points.length < 2) {
      continue;
    }
    const coordinates: [number, number][] = [];
    for (const point of track.points) {
      coordinates.push([point.lon, point.lat]);
    }
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates },
    });
  }
  return { type: "FeatureCollection", features };
}

function heatCollection(tracks: readonly StoryMapTrack[]): FeatureCollection<Point> {
  const features: Feature<Point>[] = [];
  for (const track of tracks) {
    if (track.tone !== "heat") {
      continue;
    }
    for (const point of track.points) {
      features.push({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: [point.lon, point.lat] },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

function TrackSketch({
  tracks,
  bounds,
  marker,
}: {
  tracks: readonly StoryMapTrack[];
  bounds: GeoBounds;
  marker?: LatLon;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      role="img"
      aria-label="Route sketch"
    >
      <rect width="100" height="100" fill="#16131f" />
      {tracks.map((track) => (
        <polyline
          key={track.activityId}
          points={track.points
            .map((point) => {
              const placed = project(point, bounds);
              return `${placed.x},${placed.y}`;
            })
            .join(" ")}
          fill="none"
          stroke={LINE_STYLE[track.tone].color}
          strokeWidth={track.tone === "hot" ? 1.8 : 0.7}
          strokeOpacity={LINE_STYLE[track.tone].opacity}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {marker ? (
        <circle
          cx={project(marker, bounds).x}
          cy={project(marker, bounds).y}
          r="1.8"
          fill="#ff2d6a"
        />
      ) : null}
    </svg>
  );
}

export function StoryMap({
  tracks,
  bounds,
  marker,
}: {
  tracks: readonly StoryMapTrack[];
  bounds: GeoBounds;
  marker?: LatLon;
}) {
  const reduceMotion = useReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | undefined>(undefined);
  const boundsRef = useRef(bounds);
  const reduceMotionRef = useRef(reduceMotion === true);

  useEffect(() => {
    boundsRef.current = bounds;
  }, [bounds]);

  useEffect(() => {
    reduceMotionRef.current = reduceMotion === true;
  }, [reduceMotion]);

  useEffect(() => {
    const frame = frameRef.current;
    const host = hostRef.current;
    if (frame === null || host === null) {
      return;
    }
    delete frame.dataset.mapState;
    if (!canUseWebGL()) {
      frame.dataset.mapState = "fallback";
      return;
    }

    let cancelled = false;
    let failed = false;
    let removeMap: (() => void) | undefined;

    void (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled || !host.isConnected) {
          return;
        }
        const map = new maplibre.Map({
          container: host,
          fadeDuration: reduceMotionRef.current ? 0 : 300,
          attributionControl: { compact: true },
          maplibreLogo: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          bounds: lngLatBounds(boundsRef.current),
          fitBoundsOptions: { padding: 24, maxZoom: 14.5, duration: 0 },
          style: {
            version: 8,
            sources: {
              carto: {
                type: "raster",
                tiles: [
                  "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
                  "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
                  "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
                ],
                tileSize: 256,
                attribution: "© OpenStreetMap © CARTO",
              },
            },
            layers: [
              {
                id: "background",
                type: "background",
                paint: { "background-color": "#16131f" },
              },
              { id: "carto", type: "raster", source: "carto" },
            ],
          },
        });
        removeMap = () => {
          mapRef.current = undefined;
          map.remove();
        };
        const onError = (event: MapErrorEvent) => {
          if ("sourceId" in event || "tile" in event) {
            return;
          }
          failed = true;
          map.off("error", onError);
          mapRef.current = undefined;
          map.remove();
          removeMap = undefined;
          if (!cancelled) {
            frame.dataset.mapState = "fallback";
          }
        };
        map.on("error", onError);
        map.on("load", () => {
          map.off("error", onError);
          if (cancelled || failed) {
            return;
          }
          mapRef.current = map;
          map.fitBounds(lngLatBounds(boundsRef.current), {
            padding: 24,
            maxZoom: 14.5,
            duration: 0,
          });
          const heat = heatCollection(tracks);
          if (heat.features.length > 0) {
            map.addSource("heat", { type: "geojson", data: heat });
            map.addLayer({
              id: "heat",
              type: "heatmap",
              source: "heat",
              paint: {
                "heatmap-weight": 1,
                "heatmap-intensity": 1.2,
                "heatmap-radius": 16,
                "heatmap-opacity": 0.85,
                "heatmap-color": [
                  "interpolate",
                  ["linear"],
                  ["heatmap-density"],
                  0,
                  "rgba(22,19,31,0)",
                  0.25,
                  "#3ee8ff",
                  0.5,
                  "#c8f542",
                  0.75,
                  "#ff2d6a",
                  1,
                  "#fc4c02",
                ],
              },
            });
          }
          const tones: TrackTone[] = ["dim", "heat", "hot"];
          for (const tone of tones) {
            const lines = lineCollection(tracks, tone);
            if (lines.features.length === 0) {
              continue;
            }
            const paint = LINE_STYLE[tone];
            if (tone === "hot") {
              map.addSource("hot-glow", { type: "geojson", data: lines });
              map.addLayer({
                id: "hot-glow",
                type: "line",
                source: "hot-glow",
                layout: { "line-cap": "round", "line-join": "round" },
                paint: { "line-color": "#ff2d6a", "line-width": 8, "line-opacity": 0.55 },
              });
            }
            map.addSource(`lines-${tone}`, { type: "geojson", data: lines });
            map.addLayer({
              id: `lines-${tone}`,
              type: "line",
              source: `lines-${tone}`,
              layout: { "line-cap": "round", "line-join": "round" },
              paint: {
                "line-color": paint.color,
                "line-width": paint.width,
                "line-opacity": paint.opacity,
              },
            });
          }
          if (marker !== undefined) {
            const pin = new maplibre.Marker({ color: "#ff2d6a" })
              .setLngLat([marker.lon, marker.lat])
              .addTo(map);
            const previousRemove = removeMap;
            removeMap = () => {
              pin.remove();
              previousRemove?.();
            };
          }
          map.resize();
        });
      } catch {
        if (!cancelled) {
          frame.dataset.mapState = "fallback";
        }
      }
    })();

    return () => {
      cancelled = true;
      mapRef.current = undefined;
      removeMap?.();
    };
  }, [marker, tracks]);

  useEffect(() => {
    const map = mapRef.current;
    if (map === undefined) {
      return;
    }
    map.fitBounds(lngLatBounds(bounds), {
      padding: 24,
      maxZoom: 14.5,
      duration: reduceMotion ? 0 : 600,
    });
  }, [bounds, reduceMotion]);

  return (
    <div
      ref={frameRef}
      className="story-map relative h-full min-h-0 overflow-hidden rounded-[1.25rem] border border-line bg-[#16131f]"
    >
      <div className="map-sketch pointer-events-none absolute inset-0">
        <TrackSketch tracks={tracks} bounds={bounds} marker={marker} />
        <p className="map-fallback-note absolute bottom-2 left-3 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted">
          WebGL unavailable
        </p>
      </div>
      <div ref={hostRef} className="absolute inset-0" />
    </div>
  );
}
