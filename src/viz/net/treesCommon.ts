import { circle, line, text, tween } from "./svg.ts";
import type { Kids } from "../ds/bstInsertFrames.ts";

export const R = 15;
export type P = [number, number];
export type Pos = Record<string | number, P>;

/** 중위 순서(왼쪽에서 오른쪽)로 x 를, 깊이로 y 를 정하는 이진 트리 배치. */
export function layout(
  kids: Kids,
  root: number | null,
  x0: number,
  dx: number,
  y0: number,
  dy: number
): Pos {
  const pos: Pos = {};
  let rank = 0;
  const walk = (n: number | null, d: number) => {
    if (n === null) return;
    walk(kids[n][0], d + 1);
    pos[n] = [x0 + rank++ * dx, y0 + d * dy];
    walk(kids[n][1], d + 1);
  };
  walk(root, 0);
  return pos;
}

/** a 에서 b 방향으로 r 만큼 떨어진 점. */
export function toward(a: P, b: P, r: number): P {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [a[0] + ((b[0] - a[0]) / d) * r, a[1] + ((b[1] - a[1]) / d) * r];
}

/** 노드 원 가장자리에서 가장자리까지 잇는 간선. */
export const edge = (a: P, b: P, cls = "wire") => {
  const p = toward(a, b, R);
  const q = toward(b, a, R);
  return line(p[0], p[1], q[0], q[1], cls);
};

export type NodeSt = "box" | "cmp" | "act" | "blue" | "off";

export const node = (p: P, label: string | number, st: NodeSt = "box") =>
  circle(p[0], p[1], R, st === "act" ? "act" : st === "blue" ? "bluebox" : st) +
  (st === "off"
    ? ""
    : text(
        p[0],
        p[1] + 4,
        label,
        st === "act" || st === "blue" ? "b inv" : "b"
      ));

/** 꺾은선 pts 위에서 전체 길이의 비율 t 만큼 간 점. */
export function at(pts: P[], t: number): P {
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

/** 하위 프레임 steps 를 한 장면으로 묶는다. 마지막 프레임이 정지 화면. */
export const scene = (steps: string[], caption: string, stepMs = 70) => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export { tween };
