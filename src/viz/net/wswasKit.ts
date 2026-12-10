import { circle, lerp, rect, text, tween, type Scene } from "./svg.ts";

export type Pt = [number, number];

const clamp = (t: number) => Math.max(0, Math.min(1, t));

/** t 가 a 에서 b 로 가는 동안 0 에서 1 로 오른다. */
export const seg = (t: number, a: number, b: number) =>
  clamp((t - a) / (b - a));

/** 꺾은선 pts 위의 t(0~1) 지점. */
export function at(pts: Pt[], t: number): Pt {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = clamp(t) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
}

export const dot = (p: Pt, cls = "act", r = 6) => circle(p[0], p[1], r, cls);

/** 중심 p 의 이름표 알약. act, bluebox 는 반전 글자. */
export const chip = (
  p: Pt,
  w: number,
  label: string,
  cls = "box",
  font = "sm"
) =>
  rect(p[0] - w / 2, p[1] - 10, w, 20, cls, 10) +
  text(p[0], p[1] + 4, label, /act|bluebox/.test(cls) ? font + " inv b" : font);

export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  sub = ""
) =>
  (cls === "cmp" ? rect(x, y, w, h, "box", 6) : "") +
  rect(x, y, w, h, cls, 6) +
  text(x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 4), label, "b") +
  (sub ? text(x + w / 2, y + h / 2 + 14, sub, "sm mut") : "");

/** n 개의 하위 프레임으로 f(t) 를 재생하는 장면. 마지막 프레임이 정지 화면이다. */
export const scene = (
  caption: string,
  f: (t: number) => string,
  n = 12,
  stepMs = 80
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs, caption };
};
