import {
  arrow,
  circle,
  lerp,
  moveAlong,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";

export const GRAPH: Record<number, number[]> = {
  1: [2, 3],
  2: [4],
  3: [4],
  4: [],
};
export const POS: Record<number, [number, number]> = {
  1: [120, 56],
  2: [56, 126],
  3: [184, 126],
  4: [120, 196],
};

export type BfsEv =
  | { kind: "deq"; n: number; queue: number[]; order: number[] }
  | { kind: "enq"; from: number; n: number; queue: number[] }
  | { kind: "skip"; from: number; n: number };

/** 큐에 넣는 시점에 seen 에 기록하므로 이미 들어간 노드는 다시 넣지 않는다. */
export function trace(start = 1): BfsEv[] {
  const out: BfsEv[] = [];
  const seen = new Set([start]);
  let queue = [start];
  const order: number[] = [];
  while (queue.length) {
    const n = queue[0];
    queue = queue.slice(1);
    order.push(n);
    out.push({ kind: "deq", n, queue, order: [...order] });
    for (const m of GRAPH[n]) {
      if (seen.has(m)) out.push({ kind: "skip", from: n, n: m });
      else {
        seen.add(m);
        queue = [...queue, m];
        out.push({ kind: "enq", from: n, n: m, queue });
      }
    }
  }
  return out;
}

const R = 18;
const QX = (i: number) => 356 + 58 * i;
const QY = 60;
const OY = 170;
const FL = 5;
const VIA: Record<number, [number, number][]> = {
  2: [
    [56, 16],
    [300, 16],
  ],
  3: [[250, 126]],
  4: [[250, 196]],
};

type St = {
  queue: number[];
  order: number[];
  seen: number[];
  shift: number;
  mv: { x: number; y: number; v: string; ghost?: boolean } | null;
};

const edge = (a: number, b: number): [number, number, number, number] => {
  const [ax, ay] = POS[a];
  const [bx, by] = POS[b];
  const d = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / d;
  const uy = (by - ay) / d;
  return [
    ax + ux * (R + 2),
    ay + uy * (R + 2),
    bx - ux * (R + 6),
    by - uy * (R + 6),
  ];
};

function draw(st: St): string {
  let g = "";
  for (const a of [1, 2, 3, 4])
    for (const b of GRAPH[a]) g += arrow(...edge(a, b), "wire");
  for (const n of [1, 2, 3, 4]) {
    const [x, y] = POS[n];
    const done = st.order.includes(n);
    const cls = done ? "cmp" : st.seen.includes(n) ? "bluebox" : "off";
    g +=
      circle(x, y, R, cls) +
      text(x, y + 4, n, cls === "bluebox" ? "b inv" : "b");
    if (done) {
      const k = st.order.indexOf(n) + 1;
      g +=
        circle(x + 15, y - 15, 9, "act") +
        text(x + 15, y - 11.5, k, "sm b inv");
    }
  }
  for (let i = 0; i < 4; i++) {
    g +=
      chip(QX(i), QY, "", "off", 52, 30) + chip(QX(i), OY, "", "off", 52, 30);
  }
  st.queue.forEach((v, i) => (g += chip(QX(i + st.shift), QY, v, "bluebox")));
  st.order.forEach((v, i) => (g += chip(QX(i), OY, v, "box")));
  g +=
    text(566, QY + 4, "큐", "b", "start") +
    text(566, OY + 4, "방문 순서", "b", "start");
  g +=
    text(QX(0), QY - 24, "앞", "sm mut") + text(QX(3), QY - 24, "뒤", "sm mut");
  if (st.mv)
    g += chip(st.mv.x, st.mv.y, st.mv.v, st.mv.ghost ? "off" : "act", 36);
  g +=
    circle(300, 232, 6, "bluebox") +
    text(310, 236, "큐에 들어감", "sm mut", "start") +
    circle(396, 232, 6, "cmp") +
    text(406, 236, "방문 끝", "sm mut", "start") +
    circle(468, 232, 6, "off") +
    text(478, 236, "아직", "sm mut", "start");
  return g;
}

export const viz: NetViz = {
  title: "큐로 너비 우선 탐색하는 과정",
  label:
    "큐에서 노드를 꺼내 방문하고 이웃을 뒤에 넣는 너비 우선 탐색, 이미 큐에 넣은 노드는 다시 넣지 않음",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const evs = trace();
    let queue = [1];
    let order: number[] = [];
    let seen = [1];
    const still = () => draw({ queue, order, seen, shift: 0, mv: null });
    const play = (list: BfsEv[], caption: string, init = false): Scene => {
      const steps: string[] = init ? [still()] : [];
      for (const e of list) {
        if (e.kind === "deq") {
          const path: [number, number][] = [
            [QX(0), QY],
            [QX(order.length), OY],
          ];
          const fl = moveAlong(path, FL, (x, y) => ({ x, y }));
          const rest = e.queue;
          const frames = fl.map((p, i) => {
            const t = (i + 1) / FL;
            return draw({
              queue: rest,
              order,
              seen,
              shift: 1 - t,
              mv: { ...p, v: String(e.n) },
            });
          });
          order = e.order;
          queue = e.queue;
          steps.push(...frames.slice(0, -1), still());
        } else if (e.kind === "enq") {
          const [sx, sy] = edge(e.from, e.n);
          const path: [number, number][] = [
            [sx, sy],
            POS[e.n],
            ...VIA[e.n],
            [QX(queue.length), QY],
          ];
          const fl = moveAlong(path, FL + 2, (x, y) => ({ x, y }));
          const before = queue;
          const frames = fl.map(p =>
            draw({
              queue: before,
              order,
              seen,
              shift: 0,
              mv: { ...p, v: String(e.n) },
            })
          );
          queue = e.queue;
          seen = [...seen, e.n];
          steps.push(...frames.slice(0, -1), still());
        } else {
          const [sx, sy, ex, ey] = edge(e.from, e.n);
          const mid: [number, number] = [lerp(sx, ex, 0.7), lerp(sy, ey, 0.7)];
          const fl = moveAlong([[sx, sy], mid, [sx, sy]], FL * 2, (x, y) => ({
            x,
            y,
          }));
          const frames = fl.map(p =>
            draw({
              queue,
              order,
              seen,
              shift: 0,
              mv: { ...p, v: String(e.n), ghost: true },
            })
          );
          steps.push(...frames.slice(0, -1), still());
        }
      }
      return { svg: steps[steps.length - 1], steps, caption, stepMs: 150 };
    };
    return [
      play(
        evs.slice(0, 3),
        "1 을 꺼내 방문하고 이웃 2, 3 을 큐 뒤에 넣습니다.",
        true
      ),
      play(evs.slice(3, 5), "2 를 꺼내 방문하고 이웃 4 를 큐 뒤에 넣습니다."),
      play(
        evs.slice(5, 7),
        "3 을 꺼낼 때 이웃 4 는 이미 큐에 넣었으므로 다시 넣지 않습니다."
      ),
      play(
        evs.slice(7, 8),
        "4 를 꺼내면 큐가 비고 방문 순서가 1, 2, 3, 4 로 정해집니다."
      ),
    ];
  },
};
