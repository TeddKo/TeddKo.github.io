import { circle, text, type Scene } from "./svg.ts";

/** t0 걸음부터 len 걸음 동안 0 에서 1 로 늘어나는 진행률. */
export const prog = (t: number, t0: number, len: number) =>
  Math.max(0, Math.min(1, (t - t0) / len));

/** 값이 적힌 칩. cls 는 act, bluebox, box, off 중 하나. */
export const chip = (
  x: number,
  y: number,
  v: string | number,
  cls = "act",
  r = 11
) =>
  circle(x, y, r, cls) +
  text(x, y + 4, v, cls === "off" ? "b mut" : cls === "box" ? "b" : "b inv");

/** 걸음 0..T 를 draw 로 그린 하위 프레임으로 장면 하나를 만든다. */
export const scene = (
  caption: string,
  T: number,
  draw: (t: number) => string,
  stepMs = 60
): Scene => {
  const steps = Array.from({ length: T + 1 }, (_, t) => draw(t));
  return { svg: steps[T], steps, stepMs, caption };
};
