import { rect, text, type Scene } from "./svg.ts";

export type Pt = [number, number];

const wOf = (s: string) => Math.max(34, s.length * 7 + 14);

/** 값 칩. 라벨 길이에 맞춰 폭이 정해진다. */
export const pill = (x: number, y: number, label: string, cls = "bluebox") =>
  rect(x - wOf(label) / 2, y - 9, wOf(label), 18, cls, 9) +
  text(
    x,
    y + 4,
    label,
    cls === "bluebox" || cls === "act" ? "sm b inv" : "sm b"
  );

export const hold = (n: number, f: string): string[] => Array(n).fill(f);

export const scene = (
  steps: string[],
  caption: string,
  stepMs = 70
): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export const clamp = (t: number) => Math.max(0, Math.min(1, t));

/** 꺾은선 pts 를 따라 비율 u(0~1) 지점의 좌표. */
export function along(pts: Pt[], u: number): Pt {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = clamp(u) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const f = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f,
  ];
}
