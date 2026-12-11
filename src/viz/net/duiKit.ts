import { circle, moveAlong, rect, text, type Scene } from "./svg.ts";

export type P = [number, number];

const filled = (c: string) => c === "act" || c === "bluebox";

/** 이름표가 붙은 상자. */
export const nb = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string | number,
  cls = "box"
) =>
  rect(x, y, w, h, cls, 6) +
  text(
    x + w / 2,
    y + h / 2 + 4,
    label,
    filled(cls) ? "b inv" : cls === "off" ? "sm mut" : "b"
  );

export const dot = ([x, y]: P, cls = "act", r = 5) => circle(x, y, r, cls);

export const route = (pts: P[], n: number): P[] =>
  moveAlong(pts, n, (x, y) => [x, y] as P);

export const hold = <T>(s: T, n: number): T[] =>
  Array.from({ length: n }, () => s);

/** 짧은 쪽 마지막 상태를 늘려 길이를 맞춘다. */
export const pad = <T>(a: T[], n: number): T[] =>
  a.length >= n ? a : [...a, ...hold(a[a.length - 1], n - a.length)];

export const sync = <A, B>(a: A[], b: B[]): [A[], B[]] => {
  const n = Math.max(a.length, b.length);
  return [pad(a, n), pad(b, n)];
};

export const scene = (
  frames: string[],
  caption: string,
  stepMs = 90
): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs,
  caption,
});
