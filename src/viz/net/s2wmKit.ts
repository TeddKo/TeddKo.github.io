import { circle, lerp, rect, text, tween, type Scene } from "./svg.ts";

export {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
} from "./svg.ts";
export type { NetViz, Scene } from "./svg.ts";

export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 꺾은선 points 위의 u(0~1) 지점. */
export function along(p: [number, number][], u: number): [number, number] {
  const len = p
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  let d = Math.min(1, Math.max(0, u)) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const s = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(p[k][0], p[k + 1][0], s), lerp(p[k][1], p[k + 1][1], s)];
}

const tcls = (cls: string) =>
  cls === "act" || cls === "bluebox"
    ? "b inv"
    : cls === "cmp"
      ? "b hot"
      : cls === "off"
        ? "b mut"
        : "b";

export const chip = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box"
) =>
  rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, tcls(cls));

export const dot = (p: [number, number], cls = "act", r = 7) =>
  circle(p[0], p[1], r, cls);

export const scm = (
  caption: string,
  n: number,
  f: (t: number) => string,
  stepMs = 70
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, caption, stepMs };
};

export const head = (s: string) => text(16, 24, s, "h", "start");

/** n 걸음짜리 장면. 마지막 프레임이 svg. */
export const sc = (
  caption: string,
  n: number,
  f: (t: number) => string
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, caption, stepMs: 90 };
};
