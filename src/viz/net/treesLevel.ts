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

const FINAL = buildTree(KEYS);
const POS = layout(FINAL, KEYS[0], 250, 62, 36, 46);
const SLOTS = 5;
const QP = (i: number): P => [100 + i * 36, 226];
const RP = (i: number): P => [100 + i * 36, 272];
const below = (k: number): P => [POS[k][0], POS[k][1] + R + 9];

/** 큐에서 꺼내는 순서 = 레벨 순서. 꺼낼 때의 큐 상태를 함께 돌려준다. */
export function levelRun(): { out: number[]; queues: number[][] } {
  const q = [KEYS[0]];
  const out: number[] = [];
  const queues: number[][] = [];
  while (q.length) {
    queues.push([...q]);
    const n = q.shift()!;
    out.push(n);
    for (const c of FINAL[n]) if (c !== null) q.push(c);
  }
  return { out, queues };
}

type Chip = { k: number; p: P };
type St = {
  q: Chip[];
  done: number[];
  now?: number;
  fly?: Chip[];
  band?: number;
};

function draw(s: St): string {
  let g = "";
  if (s.band !== undefined)
    g += rect(30, POS[8][1] + s.band - 22, 640, 44, "cmp", 8);
  for (const p of KEYS)
    for (const c of FINAL[p]) if (c !== null) g += edge(POS[p], POS[c]);
  for (const k of KEYS) {
    const onBand =
      s.band !== undefined && Math.abs(POS[k][1] - (POS[8][1] + s.band)) < 20;
    const st: NodeSt =
      k === s.now || onBand ? "act" : s.done.includes(k) ? "blue" : "box";
    g += node(POS[k], k, st);
  }
  s.done.forEach((k, i) => {
    g +=
      circle(POS[k][0] + 14, POS[k][1] - 14, 8, "box") +
      text(POS[k][0] + 14, POS[k][1] - 10.5, i + 1, "sm b");
  });
  for (let i = 0; i < SLOTS; i++)
    g += rect(QP(i)[0] - 16, QP(i)[1] - 16, 32, 32, "panel", 6);
  KEYS.forEach(
    (_, i) => (g += rect(RP(i)[0] - 16, RP(i)[1] - 13, 32, 26, "panel", 6))
  );
  s.done.forEach(
    (k, i) =>
      (g +=
        circle(...RP(i), 11, "bluebox") +
        text(RP(i)[0], RP(i)[1] + 4, k, "sm b inv"))
  );
  g += text(46, 231, "큐", "sm b mut") + text(46, 277, "방문 결과", "sm b mut");
  g +=
    text(QP(0)[0], QP(0)[1] - 24, "앞", "sm b mut") +
    text(QP(SLOTS - 1)[0], QP(SLOTS - 1)[1] - 24, "뒤", "sm b mut");
  for (const c of [...s.q, ...(s.fly ?? [])])
    g += circle(...c.p, 11, "box") + text(c.p[0], c.p[1] + 4, c.k, "sm b");
  return g;
}

export const viz: NetViz = {
  title: "레벨 순회: 큐에서 꺼낸 노드의 자식을 큐 뒤에 넣는다",
  label:
    "큐 맨 앞 노드를 꺼내 방문하고 그 자식을 큐 뒤에 넣는 일을 반복해 위층부터 왼쪽에서 오른쪽으로 방문하는 레벨 순회 애니메이션",
  W: 680,
  H: 296,
  scenes(): Scene[] {
    const done: number[] = [];
    let q: number[] = [KEYS[0]];
    const frames: string[] = [];
    const st = (extra: Partial<St> = {}): string =>
      draw({
        q: q.map((k, i) => ({ k, p: QP(i) })),
        done: [...done],
        ...extra,
      });
    const marks: number[] = [];
    frames.push(st(), st());
    const step = (n: number) => {
      const kids = FINAL[n].filter((c): c is number => c !== null);
      const rest = q.slice(1);
      tween(4, t => t).forEach(t =>
        frames.push(
          draw({
            q: rest.map((k, i) => ({ k, p: at([QP(i + 1), QP(i)], t) })),
            fly: [{ k: n, p: at([QP(0), below(n)], t) }],
            done: [...done],
          })
        )
      );
      done.push(n);
      q = rest;
      frames.push(st({ now: n }), st({ now: n }));
      tween(4, t => t).forEach(t =>
        frames.push(
          st({
            now: n,
            fly: kids.map((k, j) => ({
              k,
              p: at([below(n), [below(n)[0], 202], QP(q.length + j)], t),
            })),
          })
        )
      );
      q = [...q, ...kids];
      frames.push(st());
    };
    const order = levelRun().out;
    const groups = [order.slice(0, 1), order.slice(1, 3), order.slice(3)];
    const caps = [
      "8 을 꺼내 방문하면 자식 3, 10 이 큐 뒤로 들어갑니다.",
      "3 과 10 이 차례로 나오고 그 자식 1, 6, 14 가 줄을 섭니다.",
      "1, 6, 14, 4 가 차례로 나오면 큐가 비고 방문이 끝납니다.",
    ];
    const out: Scene[] = [];
    groups.forEach((g, i) => {
      const start = frames.length;
      if (i) frames.push(st());
      g.forEach(step);
      out.push(scene(frames.slice(start), caps[i], 64));
    });
    const ys = KEYS.map(k => POS[k][1]);
    const Y = [...new Set(ys)].sort((a, b) => a - b).map(y => y - POS[8][1]);
    const fin: string[] = [];
    const band = (b: number) => st({ band: b });
    fin.push(band(Y[0]));
    for (let d = 0; d < Y.length - 1; d++)
      tween(4, t => Y[d] + (Y[d + 1] - Y[d]) * t).forEach(b =>
        fin.push(band(b))
      );
    fin.push(band(Y[Y.length - 1]), band(Y[Y.length - 1]));
    out.push(
      scene(
        fin,
        "큐에서 나온 순서는 층마다 왼쪽에서 오른쪽으로 이어집니다.",
        64
      )
    );
    return out;
  },
};
