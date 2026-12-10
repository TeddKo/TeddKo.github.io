import { rect, text, tween, type Scene } from "./svg.ts";

export const pr = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 꺾은선 pts 위에서 진행률 p(0~1) 인 지점. */
export function along(pts: [number, number][], p: number): [number, number] {
  const len = pts
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = p * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u,
  ];
}

const width = (s: string) =>
  14 + [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 11 : 6.6), 0);

/** 라벨이 붙은 토큰 칩. cls 는 act, bluebox, off 중 하나. */
export function chip(x: number, y: number, label: string, cls = "act", h = 16) {
  const w = width(label);
  return (
    rect(x - w / 2, y - h / 2, w, h, cls, h / 2) +
    text(x, y + 4, label, "sm b " + (cls === "off" ? "mut" : "inv"))
  );
}

/** t 가 a~b 일 때 pts 를 따라 이동하는 칩. keep 이면 도착 뒤에도 남는다. */
export function fly(
  t: number,
  a: number,
  b: number,
  pts: [number, number][],
  label: string,
  cls = "act",
  keep = false
) {
  if (t < a || (t > b && !keep)) return "";
  const [x, y] = along(pts, pr(t, a, b));
  return chip(x, y, label, cls);
}

/** n 걸음짜리 장면. draw(t) 는 t = 1/n … 1 로 호출된다. */
export function film(
  n: number,
  caption: string,
  draw: (t: number) => string,
  stepMs = 100
): Scene {
  const steps = tween(n, draw);
  return { svg: steps[n - 1], steps, stepMs, caption };
}
