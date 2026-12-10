import { circle, rect, text, tween, type Scene } from "./svg.ts";

const filled = (cls: string) =>
  cls.split(" ").some(c => c === "act" || c === "bluebox");

/** 이름표가 붙은 칩. 중심 (x, y). */
export const chip = (x: number, y: number, s: string, cls = "box", w = 64) =>
  rect(x - w / 2, y - 12, w, 24, cls, 12) +
  text(x, y + 4, s, "b sm" + (filled(cls) ? " inv" : ""));

export const dot = (x: number, y: number, cls = "act", r = 6) =>
  circle(x, y, r, cls);

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** 갔다가 돌아오는 값: f 0→1 에 a→b→a. */
export const bounce = (a: number, b: number, f: number) =>
  a + (b - a) * (f < 0.5 ? f * 2 : (1 - f) * 2);

/** n 개 하위 프레임으로 장면 하나를 만든다. 마지막 프레임이 정지 화면이다. */
export const scene = (
  n: number,
  caption: string,
  draw: (f: number, i: number) => string,
  stepMs = 100
): Scene => {
  const steps = tween(n, f => f).map((f, i) => draw(f, i));
  return { svg: steps[n - 1], steps, stepMs, caption };
};
