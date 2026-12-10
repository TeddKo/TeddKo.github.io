import { moveAlong, rect, text, type Scene } from "./svg.ts";

/** 중심 (x, y) 에 가운데 정렬한 라벨 칩. act, bluebox 위에는 흰 글자를 쓴다. */
export const chip = (
  x: number,
  y: number,
  w: number,
  label: string,
  cls = "box",
  tcls = "b"
) =>
  rect(x - w / 2, y - 13, w, 26, cls, 6) +
  text(
    x,
    y + 4,
    label,
    cls === "act" || cls === "bluebox" ? tcls + " inv" : tcls
  );

export const scene = (
  caption: string,
  steps: string[],
  stepMs = 140
): Scene => ({ svg: steps[steps.length - 1], steps, stepMs, caption });

export type Pt = [number, number];

/** a 에서 b 까지 n 걸음 이동하는 점의 좌표들. */
export const fly = (a: Pt, b: Pt, n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as Pt);
