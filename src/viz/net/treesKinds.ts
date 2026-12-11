import { circle, text, tween, type NetViz, type Scene } from "./svg.ts";
import { at, edge, node, scene, type P } from "./treesCommon.ts";

const SLOTS: P[] = [
  [340, 60],
  [200, 130],
  [480, 130],
  [130, 210],
  [270, 210],
  [410, 210],
  [550, 210],
];
const PARENT = [-1, 0, 0, 1, 1, 2, 2];
const SRC: P = [40, 22];

type St = {
  placed: number[];
  shown: number[];
  chip?: { i: number; p: P };
  act?: number;
  name: string;
  stat: string;
  gap?: number;
};

/** i 번째 칸에 i + 1 번 노드가 들어간다. shown 은 점선으로 미리 보이는 칸. */
function draw(s: St, pos: P[], par: number[]): string {
  let g = "";
  s.shown.forEach(i => (g += circle(...pos[i], 15, "off")));
  for (const i of s.placed)
    if (par[i] >= 0 && s.placed.includes(par[i]))
      g += edge(pos[par[i]], pos[i]);
  for (const i of s.placed)
    g += node(pos[i], i + 1, i === s.act ? "act" : "box");
  if (s.gap !== undefined)
    g += text(pos[s.gap][0], pos[s.gap][1] + 34, "빈 칸", "sm b mut");
  if (s.chip)
    g +=
      circle(...s.chip.p, 11, "act") +
      text(s.chip.p[0], s.chip.p[1] + 4, s.chip.i + 1, "sm b inv");
  [...new Set(pos.map(p => p[1]))].forEach(
    (y, d) => (g += text(24, y + 4, "깊이 " + d, "sm b mut", "start"))
  );
  g += text(664, 258, s.stat, "b", "end") + text(664, 280, s.name, "b", "end");
  return g;
}

/** slots 에 들어갈 칸 순서 order 를 차례로 채우는 하위 프레임. */
function fill(
  pre: number[],
  order: number[],
  shown: number[],
  name: string | ((n: number) => string),
  stat: (n: number) => string,
  pos = SLOTS,
  par = PARENT,
  gap?: number
): string[] {
  const nm = (n: number) => (typeof name === "string" ? name : name(n));
  const f: string[] = [];
  const placed = [...pre];
  for (const i of order) {
    const to = pos[i];
    const via: P[] = [SRC, [to[0], SRC[1]], to];
    const base = {
      shown,
      name: nm(placed.length + 1),
      stat: stat(placed.length + 1),
      gap,
    };
    tween(5, t => t).forEach(t =>
      f.push(
        draw(
          { ...base, placed: [...placed], chip: { i, p: at(via, t) } },
          pos,
          par
        )
      )
    );
    placed.push(i);
    f.push(draw({ ...base, placed: [...placed], act: i }, pos, par));
  }
  f.push(
    draw(
      {
        shown,
        name: nm(placed.length),
        stat: stat(placed.length),
        placed: [...placed],
        gap,
      },
      pos,
      par
    )
  );
  return f;
}

export const CHAIN: P[] = [0, 1, 2, 3].map(
  i => [190 + i * 90, 60 + i * 58] as P
);
const CHAIN_PAR = [-1, 0, 1, 2];

export const viz: NetViz = {
  title: "이진 트리의 종류: 노드가 채워지는 모양",
  label:
    "노드가 층 순서대로 꽉 채워지는 포화 이진 트리, 마지막 층만 왼쪽부터 채워지는 완전 이진 트리, 한쪽으로만 이어지는 편향 트리의 애니메이션",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const h = (n: number) =>
      "노드 " + n + " · 높이 " + Math.floor(Math.log2(n));
    const full = fill(
      [],
      [0, 1, 2, 3, 4, 5, 6],
      SLOTS.map((_, i) => i),
      n => ([1, 3, 7].includes(n) ? "포화 이진 트리" : ""),
      h
    );
    const complete = fill(
      [0, 1, 2],
      [3, 4, 5],
      [3, 4, 5, 6],
      "완전 이진 트리",
      h
    );
    const gapped = fill(
      [0, 1, 2],
      [4, 5],
      [3, 4, 5, 6],
      "빈틈이 있는 트리",
      h,
      SLOTS,
      PARENT,
      3
    );
    const skew = fill(
      [],
      [0, 1, 2, 3],
      [],
      "편향 이진 트리",
      n => "노드 " + n + " · 높이 " + (n - 1),
      CHAIN,
      CHAIN_PAR
    );
    return [
      scene(full, "층이 위에서부터 차례로 채워져 노드 7 개가 됩니다.", 55),
      scene(complete, "마지막 층은 왼쪽 칸부터 채워집니다.", 55),
      scene(gapped, "왼쪽 칸을 비운 채 오른쪽 칸에 붙습니다.", 55),
      scene(skew, "노드가 하나씩 오른쪽 아래로만 이어집니다.", 55),
    ];
  },
};
