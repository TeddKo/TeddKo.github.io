import { KEYS, buildTree, type Kids } from "../ds/bstInsertFrames.ts";
import { order } from "../ds/traversalFrames.ts";
import { circle, text, tween, type NetViz, type Scene } from "./svg.ts";
import {
  R,
  at,
  edge,
  layout,
  scene,
  toward,
  type NodeSt,
  type P,
} from "./treesCommon.ts";

const FINAL = buildTree(KEYS);
const POS = layout(FINAL, KEYS[0], 200, 62, 56, 52);
const hover = (k: number): P => [POS[k][0], POS[k][1] - R - 9];

/** 이진 탐색 트리에서 key 를 지운 뒤의 중위 순서. 자식 둘이면 후속자로 대체. */
export function afterRemove(key: number): { root: number | null; kids: Kids } {
  const kids = structuredClone(FINAL);
  const rm = (n: number | null): number | null => {
    if (n === null) return null;
    if (key < n) kids[n][0] = rm(kids[n][0]);
    else if (key > n) kids[n][1] = rm(kids[n][1]);
    else {
      const [l, r] = kids[n];
      if (l === null) return r;
      if (r === null) return l;
      let s = r;
      while (kids[s][0] !== null) s = kids[s][0]!;
      const right = rm2(r, s);
      kids[s] = [l, right];
      return s;
    }
    return n;
  };
  const rm2 = (n: number | null, k: number): number | null => {
    if (n === null || n === k) return n === null ? null : kids[n][1];
    kids[n][0] = rm2(kids[n][0], k);
    return n;
  };
  return { root: rm(KEYS[0]), kids };
}

/** key 를 지운 뒤의 중위 순서. */
export function removed(key: number): number[] {
  const { root, kids } = afterRemove(key);
  return order("in", kids, root!);
}

/** 오른쪽 서브트리의 최솟값(후속자)과 왼쪽 서브트리의 최댓값(선행자). */
export function neighbors(key: number): { pred: number; succ: number } {
  let l = FINAL[key][0]!;
  while (FINAL[l][1] !== null) l = FINAL[l][1]!;
  let r = FINAL[key][1]!;
  while (FINAL[r][0] !== null) r = FINAL[r][0]!;
  return { pred: l, succ: r };
}

type N = { p: P; st?: NodeSt; s?: number; label?: number };
type St = {
  nodes: Record<number, N>;
  edges: [number, number][];
  hole?: number;
  chips?: { k: number; p: P; cls?: string }[];
  tags?: { p: P; s: string }[];
  label: string;
};

const gnode = (n: N, k: number) => {
  const s = n.s ?? 1;
  if (s <= 0.05) return "";
  const st = n.st ?? "box";
  const cls = st === "act" ? "act" : st === "blue" ? "bluebox" : st;
  return (
    circle(n.p[0], n.p[1], R * s, cls) +
    (s > 0.9
      ? text(
          n.p[0],
          n.p[1] + 4,
          n.label ?? k,
          st === "act" || st === "blue" ? "b inv" : "b"
        )
      : "")
  );
};

function draw(s: St): string {
  let g = "";
  if (s.hole !== undefined) g += circle(...POS[s.hole], R, "off");
  for (const [a, b] of s.edges) {
    const A = s.nodes[a];
    const B = s.nodes[b];
    if (!A || !B || (A.s ?? 1) <= 0.05 || (B.s ?? 1) <= 0.05) continue;
    const p = toward(A.p, B.p, R);
    const q = toward(B.p, A.p, R);
    g += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" class="wire" />`;
  }
  for (const k of Object.keys(s.nodes)) g += gnode(s.nodes[+k], +k);
  for (const t of s.tags ?? []) g += text(t.p[0], t.p[1], t.s, "sm b mut");
  for (const c of s.chips ?? []) g += circle(...c.p, 7, c.cls ?? "act");
  g +=
    text(664, 24, s.label, "b", "end") +
    text(16, 24, "원래 트리", "sm b mut", "start");
  return g;
}

const EDGES: [number, number][] = [];
for (const p of KEYS)
  for (const c of FINAL[p]) if (c !== null) EDGES.push([p, c]);

const base = (): Record<number, N> =>
  Object.fromEntries(KEYS.map(k => [k, { p: POS[k] }]));
const mk = (label: string, nodes: Record<number, N>, extra: Partial<St> = {}) =>
  draw({ nodes, edges: EDGES, label, ...extra });
const hold = (n: number, fr: () => unknown) => Array.from({ length: n }, fr);

export const viz: NetViz = {
  title: "이진 탐색 트리 삭제: 자식 수에 따른 세 경우",
  label:
    "자식이 없는 리프, 자식이 하나인 노드, 자식이 둘인 노드를 지우고 트리가 다시 이어지는 삭제 애니메이션",
  W: 680,
  H: 272,
  scenes(): Scene[] {
    const out: Scene[] = [];

    {
      const f: string[] = [];
      const nodes = base();
      nodes[4].st = "cmp";
      hold(3, () => f.push(mk("자식 0개", nodes)));
      tween(6, t => 1 - t).forEach(s => {
        const n = base();
        n[4] = { p: POS[4], st: "cmp", s };
        f.push(mk("자식 0개", n));
      });
      const n2 = base();
      delete n2[4];
      hold(4, () => f.push(mk("자식 0개", n2, { hole: 4 })));
      out.push(
        scene(f, "리프 4 가 사라지고 6 의 왼쪽이 빈 자리로 남습니다.", 75)
      );
    }

    {
      const f: string[] = [];
      const nodes = base();
      nodes[10].st = "cmp";
      hold(3, () => f.push(mk("자식 1개", nodes)));
      tween(5, t => 1 - t).forEach(s => {
        const n = base();
        n[10] = { p: POS[10], st: "cmp", s };
        f.push(mk("자식 1개", n));
      });
      const up = (p: P) => {
        const n = base();
        delete n[10];
        n[14] = { p, st: "act" };
        return n;
      };
      const eds = (): [number, number][] => [
        ...EDGES.filter(([a, b]) => a !== 10 && b !== 10),
        [8, 14],
      ];
      const frame = (p: P) =>
        draw({ nodes: up(p), edges: eds(), label: "자식 1개" });
      tween(8, t => at([POS[14], POS[10]], t)).forEach(p => f.push(frame(p)));
      hold(4, () => f.push(frame(POS[10])));
      out.push(scene(f, "10 이 빠지면 자식 14 가 그 자리로 올라옵니다.", 75));
    }

    const { pred, succ } = neighbors(3);
    const kids3 = (): Record<number, N> => {
      const n = base();
      n[3].st = "cmp";
      return n;
    };
    {
      const f: string[] = [];
      const left = [hover(3), hover(pred)];
      const right = [hover(3), hover(6), hover(succ)];
      const frame = (
        chips: { k: number; p: P; cls?: string }[],
        marks: number[],
        tags: { p: P; s: string }[] = []
      ) => {
        const n = kids3();
        for (const m of marks) n[m].st = m === succ ? "act" : "blue";
        return mk("자식 2개", n, { chips, tags });
      };
      hold(2, () => f.push(frame([], [])));
      tween(10, t => t).forEach(t =>
        f.push(
          frame(
            [
              { k: pred, p: at(left, t), cls: "bluebox" },
              { k: succ, p: at(right, t) },
            ],
            []
          )
        )
      );
      const tg = [
        { p: [POS[pred][0], POS[pred][1] + R + 16] as P, s: "선행자" },
        { p: [POS[succ][0], POS[succ][1] + R + 16] as P, s: "후속자" },
      ];
      hold(6, () => f.push(frame([], [pred, succ], tg)));
      out.push(
        scene(
          f,
          "3 의 왼쪽 서브트리 최댓값과 오른쪽 서브트리 최솟값이 대체 후보입니다.",
          75
        )
      );
    }

    {
      const f: string[] = [];
      const n0 = kids3();
      n0[succ].st = "act";
      hold(2, () => f.push(mk("자식 2개", n0)));
      tween(6, t => 1 - t).forEach(s => {
        const n = kids3();
        n[succ].st = "act";
        n[3] = { p: POS[3], st: "cmp", s };
        f.push(mk("자식 2개", n));
      });
      const clone = (p: P): string => {
        const n = base();
        n[succ].st = "cmp";
        n[3] = { p, st: "act", label: succ };
        return draw({
          nodes: n,
          edges: EDGES.filter(([a, b]) => a !== 3 && b !== 3).concat([
            [8, 3],
            [3, 1],
            [3, 6],
          ]),
          label: "자식 2개",
        });
      };
      tween(9, t => at([POS[succ], POS[3]], t)).forEach(p => f.push(clone(p)));
      hold(2, () => f.push(clone(POS[3])));
      const fin = (s: number) => {
        const n = base();
        n[succ] = { p: POS[succ], st: "cmp", s };
        n[3] = { p: POS[3], st: "act", label: succ };
        return draw({
          nodes: n,
          edges: EDGES.filter(
            ([a, b]) => a !== 3 && b !== 3 && b !== succ
          ).concat([
            [8, 3],
            [3, 1],
            [3, 6],
          ]),
          label: "자식 2개",
          hole: s <= 0.05 ? succ : undefined,
        });
      };
      tween(6, t => 1 - t).forEach(s => f.push(fin(s)));
      hold(4, () => f.push(fin(0)));
      out.push(
        scene(
          f,
          "후속자 4 의 복사본이 3 의 자리로 올라가고 원래 4 는 리프로 지워집니다.",
          75
        )
      );
    }
    return out;
  },
};
