import { circle, rect, text, tween, type Scene } from "./svg.ts";

export type Pt = [number, number];

/** t 를 [a, b] 구간의 진행률 0~1 로 바꾼다. */
export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 꺾은선 pts 각 꼭짓점의 누적 진행률 0~1. */
export const cum = (pts: Pt[]) => {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = len.reduce((a, b) => a + b, 0);
  let s = 0;
  return pts.map((_, i) => (i ? (s += len[i - 1]) / total : 0));
};

/** 꺾은선 pts 위 진행률 t 의 좌표. */
export const along = (pts: Pt[], t: number): Pt => {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u,
  ];
};

export const dot = (p: Pt, cls = "act", r = 6) => circle(p[0], p[1], r, cls);

/** 이름표가 가운데 들어간 박스. */
export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  lcls = "b"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, lcls);

/** n 개 하위 프레임으로 draw(t) 를 재생하는 장면. */
export const play = (
  caption: string,
  n: number,
  draw: (t: number) => string,
  stepMs = 70
): Scene => {
  const steps = tween(n, draw);
  return { svg: steps[n - 1], steps, stepMs, caption };
};
