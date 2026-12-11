import {
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type Scene,
} from "./svg.ts";

export type Pt = [number, number];
export { circle, lerp, line, rect, text, tween };

/** 중심 (x, y) 에 놓는 칩. act, bluebox 는 반전 글자색을 쓴다. */
export const chip = (
  x: number,
  y: number,
  w: number,
  label: string,
  cls = "box"
) =>
  rect(x - w / 2, y - 11, w, 22, cls, 6) +
  text(
    x,
    y + 4,
    label,
    cls === "act" || cls === "bluebox" ? "sm b inv" : "sm b"
  );

export const fly = (
  path: Pt[],
  n: number,
  draw: (x: number, y: number) => string
) => moveAlong(path, n, draw);

/** 같은 걸음 수로 두 경로를 함께 이동한다. */
export const fly2 = (
  pa: Pt[],
  pb: Pt[],
  n: number,
  draw: (a: Pt, b: Pt) => string
) => {
  const a = moveAlong(pa, n, (x, y) => [x, y] as Pt);
  const b = moveAlong(pb, n, (x, y) => [x, y] as Pt);
  return a.map((p, i) => draw(p, b[i]));
};

export const hold = (n: number, s: string) =>
  Array.from({ length: n }, () => s);

export const scene = (
  caption: string,
  steps: string[],
  stepMs = 90
): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
