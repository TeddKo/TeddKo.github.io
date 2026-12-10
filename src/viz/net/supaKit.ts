import { circle, lerp, rect, tween, type Scene } from "./svg.ts";

/** t = 1/n … 1 로 n 프레임을 그리고 마지막 프레임을 정지 화면으로 쓰는 장면. */
export const play = (
  n: number,
  f: (t: number) => string,
  caption: string,
  stepMs = 100
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs, caption };
};

/** t 를 [a, b] 구간 0~1 로 환산한다. */
export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 꺾은선 pts 위에서 비율 t 지점의 좌표. */
export const at = (pts: [number, number][], t: number): [number, number] => {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
};

/** 꺾은선을 따라 움직이는 점. */
export const dotAt = (pts: [number, number][], t: number, cls = "act", r = 6) =>
  circle(...at(pts, t), r, cls);

/** 흰 바탕 박스 위에 강조 색을 덮는다. 아래에 깔린 점은 박스에 가려진다. */
export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  on = false,
  rx = 6
) => rect(x, y, w, h, "box", rx) + (on ? rect(x, y, w, h, "cmp", rx) : "");
