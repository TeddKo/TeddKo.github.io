import { buildTree, type Kids } from "../ds/bstInsertFrames.ts";
import { circle, text, tween, type NetViz, type Scene } from "./svg.ts";
import {
  R,
  at,
  edge,
  layout,
  node,
  scene,
  type NodeSt,
  type P,
  type Pos,
} from "./treesCommon.ts";

export const ASC = [1, 2, 3, 4, 5, 6, 7];
export const MID = [4, 2, 6, 1, 3, 5, 7];

/** 간선 수 기준 높이. 노드 하나면 0. */
export function heightOf(keys: number[]): number {
  if (!keys.length) return -1;
  const kids = buildTree(keys);
  const h = (n: number | null): number =>
    n === null ? -1 : 1 + Math.max(h(kids[n][0]), h(kids[n][1]));
  return h(keys[0]);
}

/** k 가 붙기 전에 비교를 거치는 노드 순서. */
export function pathOf(keys: number[], k: number): number[] {
  if (!keys.length) return [];
  const kids = buildTree(keys);
  const p: number[] = [];
  let n: number | null = keys[0];
  while (n !== null) {
    p.push(n);
    n = kids[n][k < n ? 0 : 1];
  }
  return p;
}

type Panel = { keys: number[]; kids: Kids; pos: Pos };
const mkPanel = (keys: number[], pos: (k: Kids) => Pos): Panel => {
  const kids = buildTree(keys);
  return { keys, kids, pos: pos(kids) };
};

const asc = mkPanel(ASC, kids => {
  const p: Pos = {};
  ASC.forEach((k, i) => (p[k] = [40 + i * 44, 62 + i * 34] as P));
  void kids;
  return p;
});
const mid = mkPanel(MID, kids => layout(kids, MID[0], 390, 44, 62, 34));

const hover = (P: Pos, k: number): P => [P[k][0] + 20, P[k][1] - R - 6];

type St = {
  n: number;
  chips: { a?: { k: number; p: P }; b?: { k: number; p: P } };
  cls: [Record<number, NodeSt>, Record<number, NodeSt>];
  label: string;
  cnt?: [number, number];
};

function drawPanel(
  pn: Panel,
  n: number,
  cls: Record<number, NodeSt>,
  chip?: { k: number; p: P }
): string {
  const placed = pn.keys.slice(0, n);
  let g = "";
  for (const p of placed)
    for (const c of pn.kids[p])
      if (c !== null && placed.includes(c)) g += edge(pn.pos[p], pn.pos[c]);
  for (const k of placed) g += node(pn.pos[k], k, cls[k] ?? "box");
  if (chip)
    g +=
      circle(...chip.p, 11, "act") +
      text(chip.p[0], chip.p[1] + 4, chip.k, "sm b inv");
  return g;
}

function draw(s: St): string {
  const h = (keys: number[]) => heightOf(keys.slice(0, s.n));
  return (
    drawPanel(asc, s.n, s.cls[0], s.chips.a) +
    drawPanel(mid, s.n, s.cls[1], s.chips.b) +
    text(150, 24, "1 부터 오름차순", "b") +
    text(520, 24, "4, 2, 6, 1, 3, 5, 7 순서", "b") +
    text(40, 288, "높이 " + h(ASC), "b", "start") +
    text(390, 288, "높이 " + h(MID), "b", "start") +
    (s.cnt
      ? text(320, 44, "거친 노드 " + s.cnt[0], "b", "end") +
        text(650, 44, "거친 노드 " + s.cnt[1], "b", "end")
      : "")
  );
}

export const viz: NetViz = {
  title: "같은 키 1~7 도 넣는 순서에 따라 모양이 달라진다",
  label:
    "1 부터 7 까지를 오름차순으로 넣으면 한쪽으로 늘어선 사슬이 되고 4 부터 가운데 순서로 넣으면 낮고 넓은 트리가 되는 애니메이션",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const groups = [
      [0, 1, 2],
      [3, 4],
      [5, 6],
    ];
    const caps = [
      "오름차순은 매번 오른쪽 끝으로 내려가고 가운데 순서는 양쪽으로 갈라집니다.",
      "오름차순 쪽 키는 갈수록 더 깊이 내려가서 붙습니다.",
      "오름차순은 높이 6 의 사슬, 가운데 순서는 높이 2 의 포화 트리가 됩니다.",
    ];
    const out: Scene[] = [];
    groups.forEach((g, gi) => {
      const f: string[] = [];
      for (const i of g) {
        const pa = pathOf(ASC.slice(0, i), ASC[i]);
        const pb = pathOf(MID.slice(0, i), MID[i]);
        const ra: P[] = [
          [asc.pos[ASC[i]][0] + 20, 46],
          ...pa.map(n => hover(asc.pos, n)),
        ];
        const rb: P[] = [
          [mid.pos[MID[i]][0] + 20, 46],
          ...pb.map(n => hover(mid.pos, n)),
        ];
        const steps = 4 * Math.max(pa.length, 1);
        const clsA: Record<number, NodeSt> = {};
        const clsB: Record<number, NodeSt> = {};
        for (let t = 1; t <= steps; t++) {
          const u = t / steps;
          const ka: Record<number, NodeSt> = {};
          const kb: Record<number, NodeSt> = {};
          pa.forEach((n, j) => {
            if (j / pa.length < u) ka[n] = "cmp";
          });
          pb.forEach((n, j) => {
            if (j / Math.max(pa.length, 1) < u) kb[n] = "cmp";
          });
          Object.assign(clsA, ka);
          Object.assign(clsB, kb);
          const ua = Math.min(1, u);
          const ub = Math.min(1, u * (pa.length / Math.max(pb.length, 1)));
          const finalA: P = [asc.pos[ASC[i]][0], asc.pos[ASC[i]][1]];
          const finalB: P = [mid.pos[MID[i]][0], mid.pos[MID[i]][1]];
          f.push(
            draw({
              n: i,
              chips: {
                a: { k: ASC[i], p: at([...ra, finalA], ua) },
                b: { k: MID[i], p: at([...rb, finalB], ub) },
              },
              cls: [{ ...ka }, { ...kb }],
              label: "",
            })
          );
        }
        f.push(
          draw({
            n: i + 1,
            chips: {},
            cls: [{ [ASC[i]]: "act" }, { [MID[i]]: "act" }],
            label: "",
          })
        );
        f.push(draw({ n: i + 1, chips: {}, cls: [{}, {}], label: "" }));
      }
      out.push(scene(f, caps[gi], 52));
    });
    {
      const f: string[] = [];
      const pa = pathOf(ASC, 7);
      const pb = pathOf(MID, 7);
      const ra = pa.map(n => hover(asc.pos, n));
      const rb = pb.map(n => hover(mid.pos, n));
      const total = 4 * (pa.length - 1);
      for (let t = 0; t <= total + 4; t++) {
        const ha = Math.min(t / 4, pa.length - 1);
        const hb = Math.min(t / 4, pb.length - 1);
        const ca = Math.floor(ha) + 1;
        const cb = Math.floor(hb) + 1;
        const ka: Record<number, NodeSt> = {};
        const kb: Record<number, NodeSt> = {};
        pa.slice(0, ca).forEach(n => (ka[n] = "cmp"));
        pb.slice(0, cb).forEach(n => (kb[n] = "cmp"));
        f.push(
          draw({
            n: 7,
            chips: {
              a: { k: 7, p: at(ra, ha / (pa.length - 1)) },
              b: { k: 7, p: at(rb, hb / (pb.length - 1)) },
            },
            cls: [ka, kb],
            label: "",
            cnt: [ca, cb],
          })
        );
      }
      out.push(
        scene(f, "7 을 찾아 내려가는 길이 오름차순 쪽에서 훨씬 깁니다.", 52)
      );
    }
    return out;
  },
};
