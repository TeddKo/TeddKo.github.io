import { lerp, rect, text } from "./svg.ts";

/** 라벨(과 보조 줄) 하나를 담은 상자. */
export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  sub = "",
  tc = "b"
) =>
  (cls === "cmp"
    ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" style="fill:var(--background)" />`
    : "") +
  rect(x, y, w, h, cls, 6) +
  text(
    x + w / 2,
    sub ? y + h / 2 - 2 : y + h / 2 + 5,
    label,
    tc + (cls === "cmp" ? " hot" : "")
  ) +
  (sub ? text(x + w / 2, y + h / 2 + 14, sub, "sm mut") : "");

/** 이동하는 이름표 칩. 가운데 (x, y) 기준. */
export const chip = (x: number, y: number, label: string, cls = "bluebox") => {
  const w = [...label].reduce(
    (a, c) => a + (c.charCodeAt(0) > 0x2e80 ? 11 : 6.6),
    14
  );
  return (
    rect(x - w / 2, y - 9, w, 18, cls, 9) +
    text(x, y + 4, label, cls === "off" ? "sm b" : "sm b inv")
  );
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** k 번째 칩이 k*gap 늦게 출발하고 마지막(n-1 번째) 칩이 t=1 에 도착하도록 나눈 진행률. */
export const stag = (t: number, k: number, n: number, gap = 0.08) =>
  clamp01((t - k * gap) / (1 - (n - 1) * gap));

export type Pt = [number, number];

/** 같은 걸음 수 n 으로 칩 여러 개가 각자 경로를 따라 도착한다. t 는 0..1. */
export const along = (pts: Pt[], t: number): Pt => {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
};
