"use client";

import "leaflet/dist/leaflet.css";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { GeoBounds, LatLon } from "@/features/geography";
import {
  lineWeightForZoom,
  type MapLineTone,
} from "@/features/wrapped/lib/map-line-weight";

type TrackTone = Exclude<MapLineTone, "halo">;

export type StoryMapTrack = {
  activityId: string;
  points: LatLon[];
  tone: TrackTone;
};

const LINE_LAYERS: Record<
  TrackTone,
  readonly { tone: MapLineTone; color: string; opacity: number }[]
> = {
  heat: [
    { tone: "halo", color: "#ff2d6a", opacity: 0.32 },
    { tone: "heat", color: "#fc4c02", opacity: 0.9 },
  ],
  dim: [{ tone: "dim", color: "#8d8798", opacity: 0.38 }],
  hot: [
    { tone: "halo", color: "#ff2d6a", opacity: 0.55 },
    { tone: "hot", color: "#c8f542", opacity: 1 },
  ],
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
    const host = hostRef.current;
    if (host === null) {
      return;
    }

    let cancelled = false;
    let removeMap: (() => void) | undefined;
    let sizeObserver: ResizeObserver | undefined;

    void (async () => {
      const leafletModule = await import("leaflet");
      const L = leafletModule.default ?? leafletModule;
      if (cancelled || !host.isConnected) {
        return;
      }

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
      map.fitBounds(paddedBounds(boundsRef.current), {
        padding: [24, 24],
        maxZoom: 14.5,
        animate: false,
      });
      L.control.zoom({ position: "topright" }).addTo(map);
      L.control
        .attribution({ prefix: false, position: "bottomright" })
        .addTo(map);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);

      const styled: { path: import("leaflet").Polyline; tone: MapLineTone }[] =
        [];
      const zoom = map.getZoom();
      for (const track of tracks) {
        if (track.points.length < 2) {
          continue;
        }
        const latlngs: [number, number][] = [];
        for (const point of track.points) {
          latlngs.push([point.lat, point.lon]);
        }
        for (const layer of LINE_LAYERS[track.tone]) {
          const path = L.polyline(latlngs, {
            renderer,
            color: layer.color,
            opacity: layer.opacity,
            weight: lineWeightForZoom(layer.tone, zoom),
            lineCap: "round",
            lineJoin: "round",
            interactive: false,
          }).addTo(map);
          styled.push({ path, tone: layer.tone });
        }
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

      map.on("zoom", () => {
        const nextZoom = map.getZoom();
        for (const item of styled) {
          item.path.setStyle({
            weight: lineWeightForZoom(item.tone, nextZoom),
          });
        }
      });
      map.invalidateSize();
      mapRef.current = map;
      sizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      sizeObserver.observe(host);
    })();

    return () => {
      cancelled = true;
      sizeObserver?.disconnect();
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
    <div className="story-map relative h-full min-h-0 overflow-hidden rounded-[1.25rem] border border-line bg-[#16131f]">
      <div ref={hostRef} className="absolute inset-0" />
    </div>
  );
}
