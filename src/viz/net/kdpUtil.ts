import { lerp, rect, text, type Scene } from "./svg.ts";

export type Pt = [number, number];

export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** 가운데 (cx, cy) 의 이름표 칩. */
export const chip = (
  cx: number,
  cy: number,
  w: number,
  label: string,
  cls = "box",
  tcls = "sm b",
  h = 22
) => rect(cx - w / 2, cy - h / 2, w, h, cls, 6) + text(cx, cy + 4, label, tcls);

/** 꺾은선 points 위의 t(0..1) 지점. */
export function along(points: Pt[], t: number): Pt {
  const len = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let d = clamp01(t) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    lerp(points[k][0], points[k + 1][0], u),
    lerp(points[k][1], points[k + 1][1], u),
  ];
}

/** 하위 프레임 목록으로 장면을 만든다. 마지막 프레임이 정지 화면이다. */
export const sceneOf = (
  steps: string[],
  caption: string,
  stepMs = 130
): Scene => ({ svg: steps[steps.length - 1], steps, stepMs, caption });
