import { lerp, tween, type Scene } from "./svg.ts";

export type Pt = [number, number];

export const seg = (p: number, a: number, b: number) =>
  Math.max(0, Math.min(1, (p - a) / (b - a)));

/** 꺾은선 pts 위에서 전체 길이의 u(0~1) 지점. */
export function along(pts: Pt[], u: number): Pt {
  const len = pts
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = u * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const v = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], v), lerp(pts[k][1], pts[k + 1][1], v)];
}

/** f(p) 를 p = 1/n … 1 로 n 번 그려 하위 프레임을 만든 장면. */
export const scene = (
  n: number,
  f: (p: number) => string,
  caption: string,
  stepMs = 90
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs, caption };
};
