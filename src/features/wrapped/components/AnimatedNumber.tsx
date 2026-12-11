"use client";

import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

export function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format: (value: number) => string;
}) {
  const reduceMotion = useReducedMotion();
  const motionValue = useMotionValue(0);
  const [label, setLabel] = useState(() => format(0));

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const controls = animate(motionValue, value, {
      duration: 1.15,
      ease: "easeOut",
      onUpdate: (latest) => {
        setLabel(format(latest));
      },
    });
    return () => {
      controls.stop();
    };
  }, [format, motionValue, reduceMotion, value]);

  if (reduceMotion) {
    return <span>{format(value)}</span>;
  }

  return <span>{label}</span>;
}
