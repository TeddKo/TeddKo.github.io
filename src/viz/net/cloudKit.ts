import { circle, lerp, rect, text, type Scene } from "./svg.ts";

export type P = [number, number];

export const head = (s: string) => text(16, 24, s, "h", "start");

/** 중심 좌표 기준 박스와 이름표. */
export const nb = (
  cx: number,
  cy: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  tcls = "b"
) => rect(cx - w / 2, cy - h / 2, w, h, cls, 6) + text(cx, cy + 4, label, tcls);

export const dot = (p: P, cls = "act", r = 6) => circle(p[0], p[1], r, cls);

/** 이름표가 붙은 둥근 칩. */
export const chip = (p: P, label: string, cls = "cmp", tcls = "sm b hot") => {
  const w =
    16 + [...label].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 11 : 6.2), 0);
  return (
    rect(p[0] - w / 2, p[1] - 10, w, 20, cls, 10) +
    text(p[0], p[1] + 4, label, tcls)
  );
};

export const mix = (a: P, b: P, t: number): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

/** 하위 프레임 묶음을 한 장면으로. */
export const mk = (caption: string, steps: string[], stepMs = 140): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  caption,
  stepMs,
});
