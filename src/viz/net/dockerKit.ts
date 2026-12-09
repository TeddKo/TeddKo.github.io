import { circle, lerp, rect, text, tween, type Scene } from "./svg.ts";

export { lerp };

export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  tc = "b"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, tc);

/** t 가 a 에서 b 로 가는 동안 0 에서 1 로 올라가는 진행도. */
export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

export const dot = (x: number, y: number, cls = "act", r = 6) =>
  circle(x, y, r, cls);

/** 꺾은선 pts 위에서 전체 길이의 u(0~1) 지점. */
export function at(pts: [number, number][], u: number): [number, number] {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = u * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const f = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)];
}

/** f(t) 를 n 번 그려 하위 프레임으로 쓰는 장면. 마지막 프레임이 svg. */
export const sc = (
  caption: string,
  f: (t: number) => string,
  n = 8,
  ms = 85
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs: ms, caption };
};
