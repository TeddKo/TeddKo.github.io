import { circle, lerp, rect, text, tween, type Scene } from "./svg.ts";

/** t 가 a 에서 b 로 가는 동안 0 에서 1 로 오르는 진행률. */
export const ph = (t: number, a: number, b: number) =>
  a === b ? Number(t >= b) : Math.min(1, Math.max(0, (t - a) / (b - a)));

export const at = (t: number, a: number, b: number, x: number, y: number) =>
  lerp(x, y, ph(t, a, b));

/** 꺾은선 pts 위에서 전체 길이의 비율 p 에 해당하는 좌표. */
export function along(pts: [number, number][], p: number): [number, number] {
  const len = pts
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = p * len.reduce((a, c) => a + c, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
}

/** 진행률 t(0~1) 의 함수로 그린 장면: n 개 하위 프레임으로 펼친다. */
export const anim = (
  n: number,
  f: (t: number) => string,
  caption: string,
  stepMs = 90
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs, caption };
};

export const hd = (s: string) => text(16, 24, s, "h", "start");

/** 박스 하나: 제목 한 줄, 선택적으로 부제 한 줄. */
export const b = (
  x: number,
  y: number,
  w: number,
  h: number,
  cls: string,
  t: string,
  sub = ""
) =>
  rect(x, y, w, h, cls, 6) +
  text(x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 4), t, "b") +
  (sub ? text(x + w / 2, y + h / 2 + 15, sub, "sm mut") : "");

/** 이름표가 붙은 알약 모양 토큰. */
export const chip = (
  cx: number,
  cy: number,
  w: number,
  label: string,
  cls = "act"
) =>
  rect(cx - w / 2, cy - 11, w, 22, cls, 11) +
  text(cx, cy + 4, label, cls === "act" || cls === "bluebox" ? "b inv" : "b");

export const dot = (p: [number, number], cls = "act", r = 6) =>
  circle(p[0], p[1], r, cls);
