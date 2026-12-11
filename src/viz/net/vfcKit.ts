import { rect, text, type Scene } from "./svg.ts";

export type Pt = [number, number];

/** k 가 a 에서 b 로 가는 동안 0 에서 1 로. */
export const ph = (k: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (k - a) / (b - a)));

/** 꺾은선 pts 위에서 비율 u 만큼 간 지점. */
export function along(pts: Pt[], u: number): Pt {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = u * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const t = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t,
  ];
}

/** 이름표가 들어간 작은 칩. */
export const chip = (
  cx: number,
  cy: number,
  w: number,
  label: string,
  cls = "box"
) =>
  rect(cx - w / 2, cy - 9, w, 18, cls, 5) +
  text(cx, cy + 4, label, "sm b" + (cls === "box" ? "" : " inv"));

/** n 프레임을 만들어 마지막 프레임을 장면 svg 로 쓴다. */
export function scene(
  n: number,
  draw: (k: number) => string,
  caption: string,
  stepMs = 70
): Scene {
  const steps = Array.from({ length: n }, (_, k) => draw(k));
  return { svg: steps[n - 1], steps, stepMs, caption };
}
