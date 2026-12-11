"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { GeoBounds, LatLon } from "@/features/geography";
import {
  lineWeightForZoom,
  type MapLineTone,
} from "@/features/wrapped/lib/map-line-weight";

type TrackTone = "heat" | "dim" | "hot";

export type StoryMapTrack = {
  activityId: string;
  points: LatLon[];
  tone: TrackTone;
};

const LINE_PAINT: Record<TrackTone, { color: string; opacity: number }> = {
  heat: { color: "#fc4c02", opacity: 0.9 },
  dim: { color: "#8d8798", opacity: 0.38 },
  hot: { color: "#c8f542", opacity: 1 },
};

function paddedBounds(bounds: GeoBounds): [[number, number], [number, number]] {
  const latSpan = Math.max(bounds.north - bounds.south, 0.012);
  const lonSpan = Math.max(bounds.east - bounds.west, 0.012);
  const midLat = (bounds.north + bounds.south) / 2;
  const midLon = (bounds.east + bounds.west) / 2;
  const latPad = latSpan * 0.18;
  const lonPad = lonSpan * 0.18;
  return [
    [midLat - latSpan / 2 - latPad, midLon - lonSpan / 2 - lonPad],
    [midLat + latSpan / 2 + latPad, midLon + lonSpan / 2 + lonPad],
  ];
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
  const mapRef = useRef<import("leaflet").Map | undefined>(undefined);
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

    let cancelled = false;
    let removeMap: (() => void) | undefined;

    void (async () => {
      const leafletModule = await import("leaflet");
      const L = leafletModule.default ?? leafletModule;
      if (cancelled || !host.isConnected || typeof L.map !== "function") {
        return;
      }

      host.replaceChildren();
      const renderer = L.canvas({ padding: 0.5 });
      const map = L.map(host, {
        attributionControl: false,
        zoomControl: false,
        keyboard: false,
        boxZoom: false,
        preferCanvas: true,
        renderer,
        fadeAnimation: !reduceMotionRef.current,
        zoomAnimation: !reduceMotionRef.current,
      });
      removeMap = () => {
        mapRef.current = undefined;
        map.remove();
      };
      L.control.zoom({ position: "topright" }).addTo(map);
      L.control
        .attribution({ prefix: false, position: "bottomright" })
        .addTo(map);
      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        {
          subdomains: ["a", "b", "c", "d"],
          attribution: "© OpenStreetMap © CARTO",
        },
      ).addTo(map);

      const styled: { path: import("leaflet").Polyline; tone: MapLineTone }[] =
        [];

      const pushLine = (
        points: LatLon[],
        tone: MapLineTone,
        color: string,
        opacity: number,
      ) => {
        if (points.length < 2) {
          return;
        }
        const latlngs: [number, number][] = [];
        for (const point of points) {
          latlngs.push([point.lat, point.lon]);
        }
        const path = L.polyline(latlngs, {
          renderer,
          color,
          opacity,
          weight: lineWeightForZoom(tone, map.getZoom()),
          lineCap: "round",
          lineJoin: "round",
          interactive: false,
        }).addTo(map);
        styled.push({ path, tone });
      };

      for (const track of tracks) {
        if (track.tone === "heat") {
          pushLine(track.points, "halo", "#ff2d6a", 0.32);
          pushLine(
            track.points,
            "heat",
            LINE_PAINT.heat.color,
            LINE_PAINT.heat.opacity,
          );
          continue;
        }
        if (track.tone === "hot") {
          pushLine(track.points, "halo", "#ff2d6a", 0.55);
          pushLine(
            track.points,
            "hot",
            LINE_PAINT.hot.color,
            LINE_PAINT.hot.opacity,
          );
          continue;
        }
        pushLine(
          track.points,
          "dim",
          LINE_PAINT.dim.color,
          LINE_PAINT.dim.opacity,
        );
      }

      if (marker !== undefined) {
        L.circleMarker([marker.lat, marker.lon], {
          renderer,
          radius: 8,
          color: "#ff2d6a",
          fillColor: "#ff2d6a",
          fillOpacity: 1,
          weight: 2,
          opacity: 1,
          interactive: false,
        }).addTo(map);
      }

      const applyWeights = () => {
        const zoom = map.getZoom();
        for (const item of styled) {
          item.path.setStyle({ weight: lineWeightForZoom(item.tone, zoom) });
        }
        frame.dataset.heatWeight = String(lineWeightForZoom("heat", zoom));
        frame.dataset.mapZoom = String(zoom);
      };

      map.fitBounds(paddedBounds(boundsRef.current), {
        padding: [24, 24],
        maxZoom: 14.5,
        animate: false,
      });
      applyWeights();
      map.on("zoom", applyWeights);
      map.on("zoomend", applyWeights);
      map.invalidateSize();
      mapRef.current = map;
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
    map.fitBounds(paddedBounds(bounds), {
      padding: [24, 24],
      maxZoom: 14.5,
      animate: reduceMotion !== true,
      duration: 0.6,
    });
  }, [bounds, reduceMotion]);

  return (
    <div
      ref={frameRef}
      className="story-map relative h-full min-h-0 overflow-hidden rounded-[1.25rem] border border-line bg-[#16131f]"
    >
      <div ref={hostRef} className="absolute inset-0" />
    </div>
  );
}
