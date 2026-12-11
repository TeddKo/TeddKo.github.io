import {
  arrow,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, legend, type Fill } from "./hashtCommon.ts";

export const TREEIFY = 8;
export const MIN_CAP = 64;
export const UNTREEIFY = 6;
const FULL = TREEIFY;
const BACK = UNTREEIFY;
const TOTAL = FULL + 1;
const NW = 34;
const ROW = 96;
const OTHER = 196;
const COL = (k: number) => 70 + k * 46;

/** 트리 깊이. 칸 순서(중위 순회)가 1~9 로 정렬되도록 깊이만 정한다. */
export const DEPTH = [3, 2, 1, 2, 0, 2, 1, 2, 3];
/** [부모, 자식] 노드 번호(0부터). */
export const EDGES: [number, number][] = [
  [4, 2],
  [4, 6],
  [2, 1],
  [2, 3],
  [6, 5],
  [6, 7],
  [1, 0],
  [7, 8],
];
/** 용량이 두 배가 될 때 옛 용량 비트가 1 이라 j+옛 용량 버킷으로 가는 예시 노드. */
export const MOVED = [1, 4, 7];
const STAY = Array.from({ length: TOTAL }, (_, k) => k).filter(
  k => !MOVED.includes(k)
);
const TREE = (k: number): [number, number] => [COL(k), 56 + DEPTH[k] * 40];
const CHAIN = (k: number): [number, number] => [COL(k), ROW];

type Node = { x: number; y: number; fill: Fill };
type St = {
  head: string;
  nodes: Node[];
  cap?: string;
  links?: [number, number][];
  tree?: boolean;
  lane?: string;
  fly?: { x: number; y: number };
};

const seq = (ks: number[]): [number, number][] =>
  ks.slice(1).map((k, i) => [ks[i], k]);
const chain = (n: number) => seq(Array.from({ length: n }, (_, k) => k));
const split = [...seq(STAY), ...seq(MOVED)];

function draw(st: St): string {
  let g = text(280, 16, st.head, "b");
  if (st.cap) g += text(20, 42, st.cap, "sm mut", "start");
  if (st.lane)
    g +=
      rect(40, OTHER - 12, 430, 48, "soft", 6) +
      text(480, ROW + 16, "j 버킷", "sm mut", "start") +
      text(480, OTHER + 16, st.lane, "sm mut", "start");
  if (st.tree)
    for (const [a, b] of EDGES)
      g += line(
        st.nodes[a].x + NW / 2,
        st.nodes[a].y + 11,
        st.nodes[b].x + NW / 2,
        st.nodes[b].y + 11,
        "wire"
      );
  st.nodes.forEach((n, i) => (g += chip(n.x, n.y, i + 1, n.fill, NW)));
  for (const [a, b] of st.links ?? [])
    g += arrow(
      st.nodes[a].x + NW + 1,
      st.nodes[a].y + 11,
      st.nodes[b].x - 1,
      st.nodes[b].y + 11,
      "wire"
    );
  if (st.fly) g += chip(st.fly.x, st.fly.y, TOTAL, "act", NW);
  return (
    g +
    legend(20, 262, [
      ["act", "새로 붙는 노드"],
      ["bluebox", "트리 노드"],
      ["box", "사슬 노드"],
    ])
  );
}

const nodes = (n: number, fill: Fill = "box"): Node[] =>
  Array.from({ length: n }, (_, k) => ({ x: COL(k), y: ROW, fill }));
const to = (
  n: Node,
  p: [number, number],
  t: number,
  fill: Fill = n.fill
): Node => ({ x: lerp(n.x, p[0], t), y: lerp(n.y, p[1], t), fill });

/** 노드가 제자리 열에서 위아래로 움직여 줄을 옮긴 뒤 줄 안에서 옆으로 모인다. */
function pack(from: Node[], head: string, cap: string, lane: string): string[] {
  const fill: Fill = "box";
  const row = (k: number): [number, number] =>
    MOVED.includes(k) ? [COL(k), OTHER] : [COL(k), ROW];
  const slot = (k: number): [number, number] =>
    MOVED.includes(k)
      ? [COL(MOVED.indexOf(k)), OTHER]
      : [COL(STAY.indexOf(k)), ROW];
  const st = (ns: Node[], links?: [number, number][]) =>
    draw({ head, cap, lane, nodes: ns, links });
  return [
    ...tween(7, t =>
      st(from.map((n, k) => to(n, row(k), t, t > 0.6 ? fill : n.fill)))
    ),
    ...tween(6, t =>
      st(
        from.map((_, k) => to({ x: row(k)[0], y: row(k)[1], fill }, slot(k), t))
      )
    ),
    st(
      from.map((_, k) => ({ x: slot(k)[0], y: slot(k)[1], fill })),
      split
    ),
  ];
}

export const viz: NetViz = {
  title: "한 버킷의 사슬이 길어지면 트리로 바뀌는 모습",
  label:
    "HashMap: 노드 8개가 있는 버킷에 아홉 번째 노드가 붙으면 용량 64 미만은 리사이즈, 64 이상은 트리로 바뀌고 6개 이하가 되면 사슬로 돌아가는 과정",
  W: 560,
  H: 280,
  scenes(): Scene[] {
    const mk = (steps: string[], caption: string, stepMs = 120): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });
    const n9 = nodes(TOTAL);
    const tail = CHAIN(FULL);
    const held = (head: string, cap?: string, count = 2) =>
      Array.from({ length: count }, () =>
        draw({ head, cap, nodes: n9, links: chain(TOTAL) })
      );
    const s1 = [
      ...moveAlong([[480, 40], [tail[0], 40], tail], 9, (x, y) =>
        draw({
          head: "노드 " + FULL + " 개인 버킷",
          nodes: nodes(FULL),
          links: chain(FULL),
          fly: { x, y },
        })
      ),
      draw({
        head: "노드 " + TOTAL + " 개",
        nodes: n9.map((n, i) =>
          i === FULL ? { ...n, fill: "act" as Fill } : n
        ),
        links: chain(TOTAL),
      }),
    ];
    const h2 = "용량 " + MIN_CAP + " 미만 · 리사이즈";
    const s2 = [
      ...Array.from({ length: 2 }, () =>
        draw({
          head: h2,
          cap: "예시 용량 16 → 32",
          nodes: n9,
          links: chain(TOTAL),
        })
      ),
      ...pack(n9, h2, "예시 용량 16 → 32", "j+16 버킷"),
    ];
    const h3 = "다른 경우 · 처음부터 용량 " + MIN_CAP;
    const cap3 = "용량 " + MIN_CAP + " 이상";
    const s3 = [
      ...held(h3, cap3, 3),
      ...tween(8, t =>
        draw({
          head: h3,
          cap: cap3,
          nodes: n9.map((n, k) =>
            to(n, TREE(k), t, t > 0.6 ? "bluebox" : "box")
          ),
          tree: t === 1,
        })
      ),
    ];
    const treeNodes: Node[] = n9.map((_, k) => ({
      x: TREE(k)[0],
      y: TREE(k)[1],
      fill: "bluebox",
    }));
    const h4 = "리사이즈 뒤 노드 " + BACK + " 개";
    const cap4 = "예시 용량 64 → 128";
    const s4 = [
      ...Array.from({ length: 2 }, () =>
        draw({ head: h4, cap: cap4, nodes: treeNodes, tree: true })
      ),
      ...pack(treeNodes, h4, cap4, "j+64 버킷"),
    ];
    return [
      mk(
        s1,
        "노드 8개가 든 버킷에 아홉 번째 노드가 붙으면 트리화를 시도합니다."
      ),
      mk(
        s2,
        "용량이 64 미만이면 트리 대신 용량을 키워 노드를 다른 버킷으로 흩어 놓으려 합니다."
      ),
      mk(s3, "용량이 64 이상인 테이블이었다면 사슬이 트리로 바뀝니다."),
      mk(
        s4,
        "리사이즈로 쪼개져 노드가 6개 이하가 되면 다시 사슬로 돌아갑니다."
      ),
    ];
  },
};
