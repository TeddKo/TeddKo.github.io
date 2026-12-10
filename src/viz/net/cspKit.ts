import { line, lerp, rect, text, tween, type Scene } from "./svg.ts";

export { lerp };

export const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** t 가 a 부터 d 동안 0 에서 1 로 진행하는 비율. */
export const prog = (t: number, a: number, d: number) => clamp((t - a) / d);

/** 이름표 칩. act, bluebox 는 반전 글자, 나머지는 기본 글자. */
export const chip = (
  x: number,
  y: number,
  label: string | number,
  cls = "act",
  w = 34
) =>
  rect(x - w / 2, y - 10, w, 20, cls, 6) +
  text(
    x,
    y + 4,
    label,
    cls === "act" || cls === "bluebox" ? "sm b inv" : "sm b"
  );

export const cross = (x: number, y: number, r = 7) =>
  line(x - r, y - r, x + r, y + r, "wire hot") +
  line(x - r, y + r, x + r, y - r, "wire hot");

/** n 개 하위 프레임으로 f(t) 를 그려 장면 하나로 만든다. 마지막 프레임이 svg 다. */
export const anim = (
  n: number,
  f: (t: number) => string,
  caption: string,
  stepMs = 90
): Scene => {
  const steps = tween(n, f);
  return { svg: steps[n - 1], steps, stepMs, caption };
};

/** 꺾은선 pts 위에서 비율 p(0~1) 만큼 간 좌표. */
export function along(pts: [number, number][], p: number): [number, number] {
  const len = pts
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = p * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
}

/** 시각 t 에 [a, a+d] 구간을 날아가는 중이면 true. last 면 도착 뒤에도 true. */
export const flying = (t: number, a: number, d: number, last = false) =>
  t >= a && (last || t < a + d);
