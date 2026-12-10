import { circle, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";

export type P = [number, number];

export const clamp = (t: number) => Math.min(1, Math.max(0, t));
/** p 가 a~b 구간에서 0~1 로 오르는 값. */
export const seg = (p: number, a: number, b: number) =>
  clamp((p - a) / (b - a));
export const pt = (a: P, b: P, t: number): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

/** 꺾은선 pts 를 따라 비율 t 만큼 간 위치. */
export function along(pts: P[], t: number): P {
  const len = pts
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = clamp(t) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  return pt(pts[k], pts[k + 1], len[k] ? Math.min(1, d / len[k]) : 1);
}

export const chip = (c: P, label = "", cls = "act", r = 8) =>
  circle(c[0], c[1], r, cls) +
  (label ? text(c[0], c[1] - r - 6, label, "sm b") : "");

export const pill = (c: P, w: number, label: string, cls = "bluebox") =>
  rect(c[0] - w / 2, c[1] - 13, w, 26, cls, 13) +
  text(
    c[0],
    c[1] + 4,
    label,
    "sm b" + (cls === "bluebox" || cls === "act" ? " inv" : "")
  );

/** 높이 60 이상이면 이름표를 위쪽에 두어 아래 이동 경로를 비운다. */
export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  sub = ""
) =>
  rect(x, y, w, h, cls, 6) +
  text(
    x + w / 2,
    h >= 60 ? y + 22 : y + h / 2 + 4,
    label,
    "b" + (cls === "cmp" ? " hot" : "")
  ) +
  (sub ? text(x + w / 2, y + 38, sub, "sm mut") : "");

/** p = 0 … 1 을 n 걸음으로 나눠 그린 하위 프레임 n+1 장. */
export const frames = (
  n: number,
  draw: (p: number) => string,
  caption: string,
  stepMs = 100
): Scene => {
  const steps = Array.from({ length: n + 1 }, (_, i) => draw(i / n));
  return { svg: steps[n], steps, stepMs, caption };
};

export const V = (
  title: string,
  label: string,
  H: number,
  scenes: Scene[]
): NetViz => ({
  title,
  label,
  W: 680,
  H,
  scenes: () => scenes,
});
