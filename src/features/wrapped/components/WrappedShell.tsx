"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConsistencyStory } from "@/features/wrapped/stories/ConsistencyStory";
import { OverviewStory } from "@/features/wrapped/stories/OverviewStory";
import { PersonalityStory } from "@/features/wrapped/stories/PersonalityStory";
import type { WrappedSummary } from "@/lib/types/wrapped";

const STORY_COUNT = 3;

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

      <div className="relative z-20 flex items-center gap-2 px-4 pt-4 sm:px-6">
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
          if (Math.abs(deltaX) < 48 && Math.abs(deltaY) < 48) {
            return;
          }
          didSwipe.current = true;
          if (Math.abs(deltaX) >= Math.abs(deltaY)) {
            if (deltaX < 0) {
              goNext();
            } else {
              goPrev();
            }
            return;
          }
          if (deltaY < 0) {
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
            target.closest("button, a, input, textarea, select")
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
            className="h-full"
            custom={direction}
            initial={
              reduceMotion ? false : { opacity: 0, x: direction * offset }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: direction * -offset }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
          >
            {index === 0 ? <OverviewStory summary={summary} /> : null}
            {index === 1 ? <ConsistencyStory summary={summary} /> : null}
            {index === 2 ? <PersonalityStory summary={summary} /> : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
