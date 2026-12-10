import { circle, lerp, rect, text, tween, type Scene } from "./svg.ts";

/** 라벨(과 보조 라벨)이 든 박스. */
export const bx = (
  x: number,
  y: number,
  w: number,
  h: number,
  cls: string,
  label: string,
  sub = ""
) =>
  rect(x, y, w, h, cls, 6) +
  (sub
    ? text(x + w / 2, y + h / 2 - 3, label, "b") +
      text(x + w / 2, y + h / 2 + 13, sub, "sm mut")
    : text(x + w / 2, y + h / 2 + 4, label, "b"));

/** 작은 칩. act 는 채운 칩이라 글자색을 뒤집는다. */
export const chip = (
  x: number,
  y: number,
  w: number,
  cls: string,
  label: string
) =>
  rect(x, y, w, 22, cls, 4) +
  text(x + w / 2, y + 15, label, "mono sm" + (cls === "act" ? " inv" : ""));

/** 번호나 글자가 든 점. */
export const dot = (x: number, y: number, label = "", cls = "act", r = 10) =>
  circle(x, y, r, cls) +
  (label
    ? text(
        x,
        y + 4,
        label,
        "sm b" + (cls === "act" || cls === "bluebox" ? " inv" : "")
      )
    : "");

export const lab = (
  x: number,
  y: number,
  s: string | number,
  cls = "sm mut",
  anchor: "start" | "middle" | "end" = "middle"
) => text(x, y, s, cls, anchor);

export const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** t 가 a 에서 b 로 가는 동안 0 에서 1 로. */
export const seg = (t: number, a: number, b: number) =>
  clamp((t - a) / (b - a));

/** 꺾은선 위의 u(0~1) 지점. */
export function at(points: [number, number][], u: number): [number, number] {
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

/** t = 1/n … 1 로 n 프레임을 그리는 장면. */
export const scn = (
  caption: string,
  n: number,
  f: (t: number) => string,
  stepMs = 100
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs, caption };
};

/** 코어 칸 줄. lit 개수만 켠다. */
export const cores = (x: number, y: number, n: number, lit: number) =>
  lab(x, y - 8, "CPU 코어", "sm mut", "start") +
  Array.from({ length: n }, (_, i) =>
    rect(x + i * 60, y, 50, 30, i < lit ? "cmp" : "panel", 6)
  ).join("");
