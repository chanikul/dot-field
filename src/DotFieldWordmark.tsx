"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createDotField, type DotFieldHandle, type DotFieldOptions } from "./dot-field";

const cn = (...parts: Array<string | undefined>): string => parts.filter(Boolean).join(" ");

export interface DotFieldWordmarkProps extends Omit<DotFieldOptions, "image" | "onReady" | "trigger"> {
  /** The word to set. */
  text: string;
  /** Draw a full stop after the word. */
  dot?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * Draws the word in the page's own typeface (it inherits font-family from its
 * parent), bright at the top of the letters and dimmer towards the baseline,
 * so the dots are dense at the top and thin out downward.
 */
function drawWordmark(canvas: HTMLCanvasElement, text: string, dot: boolean): HTMLCanvasElement | null {
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (!cw || !ch) return null;
  const W = 2200;
  const H = Math.max(8, Math.round((W * ch) / cw));
  const art = document.createElement("canvas");
  art.width = W;
  art.height = H;
  const ctx = art.getContext("2d");
  if (!ctx) return null;

  const family = getComputedStyle(canvas).fontFamily || "sans-serif";
  const tracking = -0.02;
  const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  const setFont = (size: number): void => {
    ctx.font = `600 ${size}px ${family}`;
    if ("letterSpacing" in ctx) spaced.letterSpacing = `${tracking * size}px`;
  };

  const probe = 200;
  setFont(probe);
  const m = ctx.measureText(text);
  const ascent = m.actualBoundingBoxAscent || probe * 0.74;
  const dotR = dot ? probe * 0.14 : 0;
  const gap = dot ? probe * 0.05 : 0;
  const total = m.width + gap + dotR * 2;
  const scale = Math.min((W * 0.94) / total, (H * 0.8) / ascent);

  setFont(probe * scale);
  const x0 = (W - total * scale) / 2;
  const base = H * 0.94;
  const top = base - ascent * scale;
  const fade = ctx.createLinearGradient(0, top, 0, base);
  fade.addColorStop(0, "#ffffff");
  fade.addColorStop(1, "#4a4a4a");
  ctx.fillStyle = fade;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x0, base);
  if (dot) {
    const r = dotR * scale;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x0 + (m.width + gap) * scale + r, base - r, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return art;
}

/**
 * DotFieldWordmark — a word drawn as a full-width Dot Field, in the typeface
 * the canvas inherits from its parent. Decorative: give the wrapper
 * aria-hidden. Fills its parent, which should set the band's shape (for
 * example `aspect-ratio: 4 / 1; width: 100%; position: relative`).
 */
export function DotFieldWordmark({ text, dot = false, className, style, ...options }: DotFieldWordmarkProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const key = JSON.stringify(options);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let field: DotFieldHandle | null = null;
    let cancelled = false;
    const start = (): void => {
      if (cancelled) return;
      const art = drawWordmark(canvas, text, dot);
      if (!art) return;
      field = createDotField(canvas, {
        ...(JSON.parse(key) as DotFieldOptions),
        image: art,
        onReady: () => setReady(true),
      });
    };
    // Wait for the webfont, or the letters are drawn in the fallback face.
    if (document.fonts?.ready) document.fonts.ready.then(start, start);
    else start();
    return () => {
      cancelled = true;
      field?.destroy();
    };
  }, [text, dot, key]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn("absolute inset-0 block h-full w-full", className)}
      style={{ opacity: ready ? 1 : 0, transition: "opacity 640ms ease-out", ...style }}
    />
  );
}
