import { circle, line, rect, text } from "./svg.ts";
import { GRAPH } from "../search/graphData.ts";

export const POS: [number, number][] = [
  [160, 56],
  [80, 122],
  [260, 122],
  [35, 200],
  [125, 200],
  [230, 200],
  [315, 200],
  [200, 268],
];
export const NR = 17;
export const LANE = 14;
export type NCls = "box" | "cmp" | "act" | "bluebox";

const inv = (c: string) => (c === "act" || c === "bluebox" ? "b inv" : "b");

/** 무방향 간선은 작은 번호 쪽에서 한 번만 그린다. */
export const EDGES: [number, number][] = GRAPH.flatMap((ns, a) =>
  ns.filter(b => b > a).map((b): [number, number] => [a, b])
);

/** 간선 → 노드 순서로 그린다. hot 간선은 강조색. */
export function graph(cls: (i: number) => NCls, hot: [number, number][] = []) {
  const wires = EDGES.map(([a, b]) => {
    const on = hot.some(
      h => (h[0] === a && h[1] === b) || (h[0] === b && h[1] === a)
    );
    return line(
      POS[a][0],
      POS[a][1],
      POS[b][0],
      POS[b][1],
      on ? "wire hot" : "wire"
    );
  }).join("");
  const nodes = POS.map(
    ([x, y], i) => circle(x, y, NR, "box") + circle(x, y, NR, cls(i))
  ).join("");
  const nums = POS.map(([x, y], i) => text(x, y + 4, i, inv(cls(i)))).join("");
  return wires + nodes + nums;
}

/** 움직이는 점. 칩과 달리 원이라 지나가는 길의 숫자를 덜 가린다. */
export const token = (x: number, y: number, id: number, cls: NCls = "cmp") =>
  circle(x, y, 11, cls) + text(x, y + 4, id, inv(cls));

export const slot = (x: number, y: number, w: number, h = 28) =>
  rect(x - w / 2, y - h / 2, w, h, "soft", 5);
