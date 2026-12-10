import { circle, text } from "./svg.ts";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** 꺾은선 points 위의 u(0~1) 지점. */
export function at(points: [number, number][], u: number): [number, number] {
  const len = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let d = clamp(u) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const v = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    points[k][0] + (points[k + 1][0] - points[k][0]) * v,
    points[k][1] + (points[k + 1][1] - points[k][1]) * v,
  ];
}

/** 숫자가 든 점. cls 는 box, bluebox, act, off. */
export const chip = (
  x: number,
  y: number,
  label: string | number,
  cls = "box",
  r = 11
) =>
  circle(x, y, r, cls) +
  text(
    x,
    y + 4,
    label,
    cls === "bluebox" || cls === "act"
      ? "sm b inv"
      : cls === "off"
        ? "sm mut"
        : "sm b"
  );

/** 장면 하나의 하위 프레임 n 장: t = 1/n … 1. */
export const frames = (n: number, f: (t: number) => string) =>
  Array.from({ length: n }, (_, i) => f((i + 1) / n));
