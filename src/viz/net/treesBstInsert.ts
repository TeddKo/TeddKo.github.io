import { KEYS, buildTree } from "../ds/bstInsertFrames.ts";
import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import {
  R,
  at,
  edge,
  layout,
  node,
  scene,
  type NodeSt,
  type P,
} from "./treesCommon.ts";

/** keys 가 이미 들어 있는 트리에서 k 가 비교를 거치는 노드 순서. */
export function insertPath(keys: number[], k: number): number[] {
  if (!keys.length) return [];
  const kids = buildTree(keys);
  const path: number[] = [];
  let n: number | null = keys[0];
  while (n !== null) {
    path.push(n);
    n = kids[n][k < n ? 0 : 1];
  }
  return path;
}

/** k 가 붙는 부모와 방향(0 왼쪽, 1 오른쪽). */
export function slotOf(keys: number[], k: number): [number, number] {
  const p = insertPath(keys, k);
  const n = p[p.length - 1];
  return [n, k < n ? 0 : 1];
}

const FINAL = buildTree(KEYS);
const POS = layout(FINAL, KEYS[0], 154, 62, 78, 54);
const hover = (k: number): P => [POS[k][0], POS[k][1] - R - 12];
const stream = (i: number): P => [24 + i * 30, 20];

type St = {
  placed: number[];
  cls?: Record<number, NodeSt>;
  chip?: { k: number; p: P };
  slot?: number;
  label?: string;
  used: number;
  under?: string;
};

function draw(s: St): string {
  let g = s.under ?? "";
  KEYS.forEach((k, i) => {
    if (i < s.used) g += circle(...stream(i), 10, "off");
    else if (!(s.chip && s.chip.k === k && i === s.used))
      g +=
        circle(...stream(i), 10, "box") +
        text(stream(i)[0], stream(i)[1] + 4, k, "sm b");
  });
  for (const p of s.placed)
    for (const c of FINAL[p])
      if (c !== null && s.placed.includes(c)) g += edge(POS[p], POS[c]);
  if (s.slot !== undefined) g += circle(...POS[s.slot], R, "off");
  for (const p of s.placed) g += node(POS[p], p, s.cls?.[p] ?? "box");
  if (s.chip)
    g +=
      circle(...s.chip.p, 11, "act") +
      text(s.chip.p[0], s.chip.p[1] + 4, s.chip.k, "sm b inv");
  if (s.label) g += text(664, 24, s.label, "b", "end");
  return g;
}

/** i 번째 키 삽입 하위 프레임. */
function insertSteps(i: number): string[] {
  const k = KEYS[i];
  const before = KEYS.slice(0, i);
  const path = insertPath(before, k);
  const f: string[] = [];
  const cls: Record<number, NodeSt> = {};
  const base = { placed: before, used: i };
  if (!path.length) {
    tween(5, t => at([stream(i), [stream(i)[0], 48], POS[k]], t)).forEach(p =>
      f.push(draw({ ...base, chip: { k, p }, slot: k, label: "빈 트리" }))
    );
  } else {
    tween(3, t =>
      at([stream(i), [stream(i)[0], 48], hover(path[0])], t)
    ).forEach(p => f.push(draw({ ...base, chip: { k, p } })));
    path.forEach((n, j) => {
      cls[n] = "cmp";
      const label = k + (k < n ? " < " : " > ") + n;
      f.push(
        draw({ ...base, cls: { ...cls }, chip: { k, p: hover(n) }, label })
      );
      if (j < path.length - 1)
        tween(3, t => at([hover(n), hover(path[j + 1])], t)).forEach(p =>
          f.push(draw({ ...base, cls: { ...cls }, chip: { k, p }, label }))
        );
      else
        tween(4, t => at([hover(n), hover(k), POS[k]], t)).forEach(p =>
          f.push(
            draw({ ...base, cls: { ...cls }, chip: { k, p }, slot: k, label })
          )
        );
    });
  }
  f.push(draw({ placed: [...before, k], cls: { [k]: "act" }, used: i + 1 }));
  f.push(draw({ placed: [...before, k], used: i + 1 }));
  return f;
}

export const viz: NetViz = {
  title: "이진 탐색 트리에 8, 3, 10, 1, 6, 14, 4 를 차례로 넣으면",
  label:
    "키가 루트부터 크기를 비교하며 왼쪽 또는 오른쪽으로 내려가 빈 자리에 새 리프로 붙는 삽입 애니메이션",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const groups = [
      [0, 1, 2],
      [3, 4],
      [5, 6],
    ];
    const caps = [
      "8 이 루트가 되고 3 은 왼쪽, 10 은 오른쪽 빈 자리에 붙습니다.",
      "1 과 6 은 3 아래 왼쪽, 오른쪽 빈 자리에 붙습니다.",
      "14 는 10 의 오른쪽, 4 는 6 의 왼쪽 빈 자리에 붙습니다.",
    ];
    const out: Scene[] = groups.map((g, gi) =>
      scene(
        g.flatMap(i => insertSteps(i)),
        caps[gi]
      )
    );
    const all = { placed: [...KEYS], used: KEYS.length };
    const left = [3, 1, 6, 4];
    const right = [10, 14];
    const box = (a: number[], t: number, right: boolean) => {
      const xs = a.map(k => POS[k][0]);
      const ys = a.map(k => POS[k][1]);
      const x0 = Math.min(...xs) - 22;
      const x1 = Math.max(...xs) + 22;
      const w = (x1 - x0) * t;
      return rect(
        right ? x0 : x1 - w,
        Math.min(...ys) - 22,
        w,
        Math.max(...ys) - Math.min(...ys) + 44,
        "soft",
        10
      );
    };
    const f: string[] = [];
    const lbl = (a: number[], s: string) =>
      text(
        (Math.min(...a.map(k => POS[k][0])) +
          Math.max(...a.map(k => POS[k][0]))) /
          2,
        Math.max(...a.map(k => POS[k][1])) + 36,
        s,
        "b"
      );
    tween(5, t => t).forEach(t =>
      f.push(draw({ ...all, cls: { 8: "act" }, under: box(left, t, false) }))
    );
    f.push(
      draw({
        ...all,
        cls: { 8: "act" },
        under: box(left, 1, false) + lbl(left, "< 8"),
      })
    );
    tween(5, t => t).forEach(t =>
      f.push(
        draw({
          ...all,
          cls: { 8: "act" },
          under: box(left, 1, false) + lbl(left, "< 8") + box(right, t, true),
        })
      )
    );
    f.push(
      draw({
        ...all,
        cls: { 8: "act" },
        under:
          box(left, 1, false) +
          lbl(left, "< 8") +
          box(right, 1, true) +
          lbl(right, "> 8"),
      })
    );
    out.push(
      scene(f, "8 의 왼쪽 서브트리는 모두 8 보다 작고 오른쪽은 모두 큽니다.")
    );
    return out;
  },
};
