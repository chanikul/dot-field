"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createDotField, type DotFieldOptions } from "./dot-field";

const cn = (...parts: Array<string | undefined>): string => parts.filter(Boolean).join(" ");

export interface DotFieldProps extends Omit<DotFieldOptions, "image" | "onReady" | "trigger"> {
  /** Same-origin image: a light subject on a dark background. */
  src: string;
  /** CSS selector of an ancestor whose hover or focus wakes the field, e.g. ".card". Defaults to the canvas. */
  trigger?: string;
  /** Called once the first frame of dots is on screen. */
  onReady?: () => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * DotField — a canvas that fills its parent (which needs `position: relative`
 * and a size) and fades in once the first frame is drawn. Put a still image
 * underneath it so the frame paints immediately and still shows where WebGL
 * is unavailable.
 */
export function DotField({ src, trigger, onReady, className, style, ...options }: DotFieldProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  // Options are plain values, so a string key is a stable effect dependency.
  const key = JSON.stringify(options);
  // Keep the latest callback without re-creating the field when it changes.
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const field = createDotField(canvas, {
      ...(JSON.parse(key) as DotFieldOptions),
      image: src,
      trigger: trigger ? canvas.closest<HTMLElement>(trigger) : null,
      onReady: () => {
        setReady(true);
        onReadyRef.current?.();
      },
    });
    return () => field?.destroy();
  }, [src, trigger, key]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn("absolute inset-0 block h-full w-full", className)}
      style={{ opacity: ready ? 1 : 0, transition: "opacity 640ms ease-out", ...style }}
    />
  );
}
