import { lerp, tween, type Scene } from "./svg.ts";
import { circle, rect, text } from "./svg.ts";

export type Pt = [number, number];

export const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** t 의 [a, b] 구간 진행도 (0~1). */
export const seg = (t: number, a: number, b: number) =>
  clamp((t - a) / (b - a));

/** 꺾은선 points 위에서 진행도 u (0~1) 에 해당하는 좌표. */
export function at(points: Pt[], u: number): Pt {
  const len = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let d = clamp(u) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const v = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    lerp(points[k][0], points[k + 1][0], v),
    lerp(points[k][1], points[k + 1][1], v),
  ];
}

/** 중심 (x, y) 칩. */
export const chip = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  tc = "b"
) => rect(x - w / 2, y - h / 2, w, h, cls, 6) + text(x, y + 4, label, tc);

export const dot = (p: Pt, cls = "act", r = 6) => circle(p[0], p[1], r, cls);

export const head = (s: string) => text(340, 16, s, "b");

/** 하위 프레임 n 장으로 f(t) 를 재생하는 장면. 마지막 프레임이 정지 화면이다. */
export const scene = (
  caption: string,
  n: number,
  f: (t: number) => string,
  stepMs = 90
): Scene => ({ svg: f(1), steps: tween(n, f), stepMs, caption });
