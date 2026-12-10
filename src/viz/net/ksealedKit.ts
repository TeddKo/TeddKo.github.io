import { moveAlong, rect, text, type Scene } from "./svg.ts";

export type Pt = [number, number];

export const chip = (
  cx: number,
  cy: number,
  w: number,
  label: string,
  cls = "box",
  h = 26
) =>
  (cls === "cmp" ? rect(cx - w / 2, cy - h / 2, w, h, "box", 6) : "") +
  rect(cx - w / 2, cy - h / 2, w, h, cls, 6) +
  text(cx, cy + 4, label, cls === "act" || cls === "bluebox" ? "b inv" : "b");

export const go = (pts: Pt[], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as Pt);

export const hold = <T>(x: T, n: number): T[] =>
  Array.from({ length: n }, () => x);

export const sc = (caption: string, steps: string[], stepMs = 110): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
