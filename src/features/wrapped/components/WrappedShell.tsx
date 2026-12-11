"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ClimbingStory } from "@/features/wrapped/stories/ClimbingStory";
import { ConsistencyStory } from "@/features/wrapped/stories/ConsistencyStory";
import { FavoriteSportStory } from "@/features/wrapped/stories/FavoriteSportStory";
import { OverviewStory } from "@/features/wrapped/stories/OverviewStory";
import { PersonalityStory } from "@/features/wrapped/stories/PersonalityStory";
import { RecapStory } from "@/features/wrapped/stories/RecapStory";
import { RecordsStory } from "@/features/wrapped/stories/RecordsStory";
import { RhythmStory } from "@/features/wrapped/stories/RhythmStory";
import type { WrappedSummary } from "@/lib/types/wrapped";

const STORY_COUNT = 8;

export function WrappedShell({
  summary,
  isExampleData,
}: {
  summary: WrappedSummary;
  isExampleData: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const pointerStart = useRef<{ x: number; y: number } | undefined>(undefined);
  const didSwipe = useRef(false);

  const goTo = useCallback((nextIndex: number, nextDirection: number) => {
    if (nextIndex < 0 || nextIndex >= STORY_COUNT || nextIndex === index) {
      return;
    }
    setDirection(nextDirection);
    setIndex(nextIndex);
  }, [index]);

  const goNext = useCallback(() => {
    goTo(index + 1, 1);
  }, [goTo, index]);

  const goPrev = useCallback(() => {
    goTo(index - 1, -1);
  }, [goTo, index]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.repeat
      ) {
        return;
      }
      if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        goNext();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [goNext, goPrev]);

  const offset = reduceMotion ? 0 : 72;

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 right-[-20%] h-72 w-72 rounded-full bg-strava/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-10%] left-[-15%] h-64 w-64 rounded-full bg-magenta/25 blur-3xl"
      />

      <div className="relative z-20 flex items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        {Array.from({ length: STORY_COUNT }, (_, storyIndex) => (
          <div
            key={storyIndex}
            className="h-1 flex-1 overflow-hidden rounded-full bg-line"
          >
            <div
              className={`h-full rounded-full ${
                storyIndex <= index ? "bg-lime" : "bg-transparent"
              }`}
            />
          </div>
        ))}
        <Link
          href="/"
          aria-label="Close wrapped"
          className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center text-lg leading-none text-muted transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          ×
        </Link>
      </div>

      {isExampleData ? (
        <p className="relative z-20 px-4 pt-3 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-muted sm:px-6">
          Example data
        </p>
      ) : null}

      <div
        className="relative z-10 min-h-0 flex-1 touch-none"
        onPointerDown={(event) => {
          pointerStart.current = { x: event.clientX, y: event.clientY };
          didSwipe.current = false;
        }}
        onPointerUp={(event) => {
          const start = pointerStart.current;
          pointerStart.current = undefined;
          if (start === undefined) {
            return;
          }
          const deltaX = event.clientX - start.x;
          const deltaY = event.clientY - start.y;
          const absDx = Math.abs(deltaX);
          const absDy = Math.abs(deltaY);
          if (Math.max(absDx, absDy) >= 48) {
            didSwipe.current = true;
          }
          if (absDx < 48 || absDy > absDx) {
            return;
          }
          if (deltaX < 0) {
            goNext();
          } else {
            goPrev();
          }
        }}
        onClick={(event) => {
          if (didSwipe.current) {
            didSwipe.current = false;
            return;
          }
          const target = event.target;
          if (
            target instanceof Element &&
            target.closest(
              "button, a, input, textarea, select, [data-story-interactive]",
            )
          ) {
            return;
          }
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX - bounds.left < bounds.width / 3) {
            goPrev();
            return;
          }
          goNext();
        }}
      >
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={index}
            className="h-full min-h-0"
            custom={direction}
            initial={
              reduceMotion ? false : { opacity: 0, x: direction * offset }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: direction * -offset }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
          >
            {index === 0 ? <OverviewStory summary={summary} /> : null}
            {index === 1 ? <FavoriteSportStory summary={summary} /> : null}
            {index === 2 ? <ConsistencyStory summary={summary} /> : null}
            {index === 3 ? <PersonalityStory summary={summary} /> : null}
            {index === 4 ? <RecordsStory summary={summary} /> : null}
            {index === 5 ? <ClimbingStory summary={summary} /> : null}
            {index === 6 ? <RhythmStory summary={summary} /> : null}
            {index === 7 ? <RecapStory summary={summary} /> : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
