import { moveAlong, rect, text, type Scene } from "./svg.ts";

export const P = (pts: [number, number][], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as [number, number]);

export const sc = (caption: string, draws: string[]): Scene => ({
  svg: draws[draws.length - 1],
  steps: draws,
  stepMs: 90,
  caption,
});

export const head = (s: string) => text(340, 18, s, "b");

export const chip = (
  x: number,
  y: number,
  label: string,
  w = 28,
  cls = "act"
) =>
  rect(x - w / 2, y - 8, w, 16, cls, 4) +
  text(x, y + 4, label, cls === "act" ? "sm inv" : "sm");

export const dot = (x: number, y: number, cls = "bluebox") =>
  rect(x - 5, y - 5, 10, 10, cls, 2);
