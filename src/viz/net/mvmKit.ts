import { circle, rect, text, type Scene } from "./svg.ts";

/** t 가 a~b 구간에서 0~1 로 진행하는 값. 한 장면 안에서 단계를 이어 붙일 때 쓴다. */
export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 꺾은선 pts 위 u(0~1) 지점. */
export function along(pts: [number, number][], u: number): [number, number] {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = u * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const v = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * v,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * v,
  ];
}

export const dot = (p: [number, number], cls = "act", r = 6) =>
  circle(p[0], p[1], r, cls);

/** 이름표가 붙은 노드 상자. */
export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box"
) =>
  (cls === "cmp" ? rect(x, y, w, h, "box", 6) : "") +
  rect(x, y, w, h, cls, 6) +
  text(x + w / 2, y + h / 2 + 4, label, "b");

/** 0~1 로 차오르는 막대. */
export const bar = (
  x: number,
  y: number,
  w: number,
  h: number,
  u: number,
  cls = "act"
) =>
  rect(x, y, w, h, "off", 3) + (u > 0.02 ? rect(x, y, w * u, h, cls, 3) : "");

/** 하위 프레임 n 개로 움직이는 장면. f(t) 는 t=0~1 의 SVG. */
export const sc = (
  n: number,
  caption: string,
  f: (t: number) => string,
  stepMs = 90
): Scene => {
  const steps = Array.from({ length: n }, (_, i) => f((i + 1) / n));
  return { svg: steps[n - 1], steps, stepMs, caption };
};
