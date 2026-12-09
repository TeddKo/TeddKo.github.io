import { lerp, rect, text, type Scene } from "./svg.ts";

const width = (s: string) =>
  Array.from(s).reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 11.5 : 6.8), 0);

/** 반투명 강조 박스 아래로 칩이 비치지 않게 흰 바탕을 먼저 깐다. */
export const solid = (
  x: number,
  y: number,
  w: number,
  h: number,
  cls: string,
  rx = 6
) => rect(x, y, w, h, "box", rx) + rect(x, y, w, h, cls, rx);

export type Kind = "hot" | "blue" | "mut";

/** 점 대신 쓰는 이름표 칩. 중심 (x, y). */
export function chip(x: number, y: number, label: string, kind: Kind = "hot") {
  const w = Math.round(width(label)) + 14;
  const cls = kind === "hot" ? "cmp" : kind === "blue" ? "bluebox" : "off";
  const tc = kind === "hot" ? "hot" : kind === "blue" ? "inv" : "mut";
  return (
    rect(x - w / 2, y - 9, w, 18, cls, 9) + text(x, y + 4, label, "sm b " + tc)
  );
}

/** 꺾은선 위 u(0~1) 지점. */
export function along(points: [number, number][], u: number): [number, number] {
  const len = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let d = Math.min(1, Math.max(0, u)) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const t = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    lerp(points[k][0], points[k + 1][0], t),
    lerp(points[k][1], points[k + 1][1], t),
  ];
}

/** 하위 프레임 묶음을 한 장면으로. 마지막 프레임이 정지 화면이다. */
export const scene = (
  steps: string[],
  caption: string,
  stepMs = 90
): Scene => ({ svg: steps[steps.length - 1], steps, stepMs, caption });
