import type { Scene } from "./svg.ts";

/** 하위 프레임 steps 를 장면 하나로 묶는다. 마지막 프레임이 정지 화면이다. */
export const scene = (
  steps: string[],
  caption: string,
  stepMs = 55
): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export type Pt = [number, number];

/** 꺾은선 pts 를 t(0~1) 만큼 따라간 위치. */
export function pos(pts: Pt[], t: number): Pt {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u,
  ];
}

/** 이동 구간 길이만 다른 장면 시간을 맞추려고 같은 프레임을 n 번 반복한다. */
export const hold = <T>(n: number, v: T): T[] =>
  Array.from({ length: n }, () => v);
