import { rect, text, moveAlong, type Scene } from "./svg.ts";

export type Pt = [number, number];
export type Chip = [string | null, string?];

const wOf = (s: string) => Math.max(34, s.length * 7 + 14);

/** 값 칩. 라벨 길이에 맞춰 폭이 정해진다. */
export const pill = (x: number, y: number, label: string, cls = "bluebox") =>
  rect(x - wOf(label) / 2, y - 9, wOf(label), 18, cls, 9) +
  text(x, y + 4, label, "sm b inv");

/** 윤곽만 있는 이름표 칩. */
export const tagPill = (x: number, y: number, label: string, cls = "box") =>
  rect(x - wOf(label) / 2, y - 9, wOf(label), 18, cls, 9) +
  text(x, y + 4, label, "sm b");

/** null 칩. */
export const nul = (x: number, y: number) =>
  rect(x - 18, y - 9, 36, 18, "off", 9) + text(x, y + 4, "null", "sm b mut");

export const chipAt = (x: number, y: number, [v, c = "bluebox"]: Chip) =>
  v === null ? nul(x, y) : pill(x, y, v, c);

export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box"
) => rect(x - w / 2, y - h / 2, w, h, cls, 6) + text(x, y + 4, label, "b");

export const hold = (n: number, f: string): string[] => Array(n).fill(f);

export const leg = (
  a: Pt,
  b: Pt,
  n: number,
  f: (x: number, y: number) => string
) => moveAlong([a, b], n, f);

export const scene = (
  steps: string[],
  caption: string,
  stepMs = 70
): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
