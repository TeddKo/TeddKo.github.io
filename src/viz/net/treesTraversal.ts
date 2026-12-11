import { KEYS, buildTree, type Kids } from "../ds/bstInsertFrames.ts";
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

export type Kind = "pre" | "in" | "post";
type Ev = { t: "move"; a: number; b: number } | { t: "visit"; n: number };

/** 재귀 순회를 따라 걷는 점의 이동과 방문 사건 순서. */
export function tour(kind: Kind, kids: Kids, root: number): Ev[] {
  const ev: Ev[] = [];
  const rec = (n: number) => {
    const [l, r] = kids[n];
    if (kind === "pre") ev.push({ t: "visit", n });
    if (l !== null) {
      ev.push({ t: "move", a: n, b: l });
      rec(l);
      ev.push({ t: "move", a: l, b: n });
    }
    if (kind === "in") ev.push({ t: "visit", n });
    if (r !== null) {
      ev.push({ t: "move", a: n, b: r });
      rec(r);
      ev.push({ t: "move", a: r, b: n });
    }
    if (kind === "post") ev.push({ t: "visit", n });
  };
  rec(root);
  return ev;
}

/** 방문 사건만 뽑은 노드 순서. */
export const visits = (kind: Kind): number[] =>
  tour(kind, buildTree(KEYS), KEYS[0]).flatMap(e =>
    e.t === "visit" ? [e.n] : []
  );

const FINAL = buildTree(KEYS);
const POS = layout(FINAL, KEYS[0], 150, 62, 40, 48);
const hover = (k: number): P => [POS[k][0], POS[k][1] - R - 9];
const SLOT = (i: number): P => [150 + i * 62, 250];

type St = {
  done: number[];
  now?: number;
  walker?: P;
  chip?: { k: number; p: P };
  label: string;
};

function draw(s: St): string {
  let g = "";
  for (const p of KEYS)
    for (const c of FINAL[p]) if (c !== null) g += edge(POS[p], POS[c]);
  for (const k of KEYS) {
    const st: NodeSt =
      k === s.now ? "act" : s.done.includes(k) ? "blue" : "box";
    g += node(POS[k], k, st);
  }
  if (s.walker) g += circle(...s.walker, 5, "act");
  s.done.forEach((k, i) => {
    if (s.chip && s.chip.k === k && i === s.done.length - 1) return;
    g +=
      circle(POS[k][0] + 14, POS[k][1] - 14, 8, "box") +
      text(POS[k][0] + 14, POS[k][1] - 10.5, i + 1, "sm b");
  });
  KEYS.forEach(
    (_, i) => (g += rect(SLOT(i)[0] - 20, SLOT(i)[1] - 14, 40, 28, "panel", 6))
  );
  s.done.forEach((k, i) => {
    if (s.chip && s.chip.k === k && i === s.done.length - 1) return;
    g +=
      circle(...SLOT(i), 12, "bluebox") +
      text(SLOT(i)[0], SLOT(i)[1] + 4, k, "sm b inv");
  });
  if (s.chip)
    g +=
      circle(...s.chip.p, 12, "act") +
      text(s.chip.p[0], s.chip.p[1] + 4, s.chip.k, "sm b inv");
  g += text(60, 255, "방문 결과", "sm b mut", "middle");
  g += text(664, 24, s.label, "b", "end");
  return g;
}

function walk(kind: Kind, label: string, caption: string): Scene {
  const f: string[] = [];
  const done: number[] = [];
  let at0: P = hover(KEYS[0]);
  f.push(draw({ done, walker: at0, label }));
  for (const e of tour(kind, FINAL, KEYS[0])) {
    if (e.t === "move") {
      const a = hover(e.a);
      const b = hover(e.b);
      tween(3, t => at([a, b], t)).forEach(p =>
        f.push(draw({ done: [...done], walker: p, label }))
      );
      at0 = b;
    } else {
      done.push(e.n);
      const i = done.length - 1;
      f.push(
        draw({
          done: [...done],
          now: e.n,
          walker: at0,
          chip: { k: e.n, p: POS[e.n] },
          label,
        })
      );
      tween(2, t => at([POS[e.n], SLOT(i)], t)).forEach(p =>
        f.push(
          draw({
            done: [...done],
            now: e.n,
            walker: at0,
            chip: { k: e.n, p },
            label,
          })
        )
      );
    }
  }
  for (let i = 0; i < 2; i++) f.push(draw({ done: [...done], label }));
  return scene(f, caption, 34);
}

const ROWS: [Kind, string][] = [
  ["pre", "전위"],
  ["in", "중위"],
  ["post", "후위"],
];
const RY = (r: number) => 70 + r * 70;

function results(): Scene {
  const f: string[] = [];
  const frame = (rows: number, t: number, rise: number) => {
    let g = "";
    ROWS.forEach(([kind, name], r) => {
      if (r > rows) return;
      const v = visits(kind);
      g += text(60, RY(r) + 5, name, "b");
      v.forEach((k, i) => {
        if (r === rows && i >= Math.ceil(t * v.length)) return;
        const x = SLOT(i)[0];
        const yy = kind === "in" ? RY(r) - (k - 1) * 2 * rise : RY(r);
        g +=
          circle(x, yy, 14, kind === "in" && rise > 0 ? "act" : "bluebox") +
          text(x, yy + 4, k, "sm b inv");
      });
    });
    return g;
  };
  for (let r = 0; r < 3; r++)
    tween(6, t => t).forEach(t => f.push(frame(r, t, 0)));
  tween(6, t => t).forEach(t => f.push(frame(2, 1, t)));
  f.push(frame(2, 1, 1));
  return scene(f, "중위 줄만 숫자가 왼쪽에서 오른쪽으로 갈수록 커집니다.", 34);
}

export const viz: NetViz = {
  title: "깊이 우선 순회 세 가지: 전위, 중위, 후위",
  label:
    "점이 트리를 따라 걸으며 방문하는 노드에 번호가 붙고 방문 결과 줄에 쌓이는 전위, 중위, 후위 순회 애니메이션",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      walk("pre", "전위", "전위: 노드에 처음 닿을 때 방문합니다."),
      walk("in", "중위", "중위: 왼쪽 서브트리에서 돌아온 뒤 방문합니다."),
      walk("post", "후위", "후위: 자식 서브트리를 모두 마친 뒤 방문합니다."),
      results(),
    ];
  },
};
