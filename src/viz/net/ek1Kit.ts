import { rect, text, type Scene } from "./svg.ts";

/** 하위 프레임 장면. 마지막 프레임이 멈춘 화면이 된다. */
export const play = (
  steps: string[],
  caption: string,
  stepMs = 140
): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

/** t = 1/n … 1 로 n 번, 걸음 번호 k 는 0 부터. */
export const frames = <T>(n: number, f: (t: number, k: number) => T): T[] =>
  Array.from({ length: n }, (_, k) => f((k + 1) / n, k));

/** 가운데 (x, y) 에 놓는 이름표 칩. */
export const chip = (
  x: number,
  y: number,
  w: number,
  label: string,
  cls = "box",
  tcls = "sm b"
) => rect(x - w / 2, y - 10, w, 20, cls, 5) + text(x, y + 4, label, tcls);
