import { moveAlong, text, tween, type NetViz, type Scene } from "./svg.ts";
import { chip, ushape } from "./stqKit.ts";
import { dfsFrames } from "../search/dfsFrames.ts";
import {
  graph,
  LANE,
  NR,
  POS,
  slot,
  token,
  type NCls,
} from "./srchGraphKit.ts";

const SX = 455;
const SY = (j: number) => 276 - j * 30;
const OX = (i: number) => 150 + i * 40;
const OY = 330;
const DEPTH = 8;

export type Ev = {
  kind: "push" | "pop";
  node: number;
  stack: number[];
  order: number[];
};

/** 모델 프레임의 콜 스택 길이 변화로 쌓음과 빠짐을 나눈다. */
export function events(): Ev[] {
  const fr = dfsFrames();
  const out: Ev[] = [];
  let prev: number[] = [];
  for (const f of fr) {
    if (f.list.length > prev.length)
      out.push({ kind: "push", node: f.cur, stack: f.list, order: f.order });
    else
      out.push({
        kind: "pop",
        node: prev[prev.length - 1],
        stack: f.list,
        order: f.order,
      });
    prev = f.list;
  }
  return out;
}

type St = {
  stack: number[];
  done: number[];
  order: number[];
  tok: { x: number; y: number; id: number; cls: NCls } | null;
  hot: [number, number][];
};

const draw = (s: St) =>
  graph(
    (i): NCls =>
      i === s.stack[s.stack.length - 1]
        ? "act"
        : s.stack.includes(i)
          ? "cmp"
          : s.done.includes(i)
            ? "bluebox"
            : "box",
    s.hot
  ) +
  ushape(SX, 44, 300, 32) +
  s.stack
    .map((id, j) =>
      chip(SX, SY(j), id, j === s.stack.length - 1 ? "act" : "cmp", 48, 26)
    )
    .join("") +
  text(SX + 52, 176, "콜 스택", "b", "start") +
  text(36, OY + 4, "방문 순서", "b", "start") +
  Array.from({ length: 8 }, (_, i) => slot(OX(i), OY, 32)).join("") +
  s.order.map((id, i) => chip(OX(i), OY, id, "bluebox", 32, 28)).join("") +
  (s.tok ? token(s.tok.x, s.tok.y, s.tok.id, s.tok.cls) : "");

const scene = (steps: St[], caption: string): Scene => {
  const f = steps.map(draw);
  return { svg: f[f.length - 1], steps: f, stepMs: 75, caption };
};

const FL = 5;
const PL = 4;

export const viz: NetViz = {
  title: "DFS: 콜 스택으로 끝까지 들어갑니다",
  label:
    "노드 0 에서 시작해 0, 1, 3, 4, 7, 5, 2, 6 순으로 콜 스택에 쌓으며 깊이 들어갔다가 막히면 스택에서 빠지며 되돌아오는 과정",
  W: 680,
  H: 352,
  scenes(): Scene[] {
    const evs = events();
    const pushes = evs.filter(e => e.kind === "push");
    const pops = evs.filter(e => e.kind === "pop");
    let done: number[] = [];
    const seg = (e: Ev): St[] => {
      if (e.kind === "push") {
        const prevStack = e.stack.slice(0, -1);
        const base: St = {
          stack: prevStack,
          done,
          order: e.order.slice(0, -1),
          tok: null,
          hot: [],
        };
        const j = e.stack.length - 1;
        const p = prevStack[prevStack.length - 1];
        const fl = moveAlong(
          [
            [POS[e.node][0], POS[e.node][1] - NR],
            [POS[e.node][0], LANE],
            [SX, LANE],
            [SX, SY(j) - 16],
          ],
          FL,
          (x, y): St => ({
            ...base,
            tok: { x, y, id: e.node, cls: "cmp" },
            hot: p === undefined ? [] : [[p, e.node]],
          })
        );
        fl[FL - 1] = { ...base, stack: e.stack, order: e.order };
        return fl;
      }
      const j = e.stack.length;
      done = [...done, e.node];
      const base: St = {
        stack: e.stack,
        done,
        order: e.order,
        tok: null,
        hot: [],
      };
      const lift = moveAlong(
        [
          [SX, SY(j)],
          [SX, SY(DEPTH - 1) - 40],
        ],
        PL,
        (x, y): St => ({
          ...base,
          tok: { x, y, id: e.node, cls: "bluebox" },
        })
      );
      lift[PL - 1] = base;
      return lift;
    };
    const frames = evs.map(seg);
    const split = (a: number, b: number) => frames.slice(a, b).flat();
    const last = frames[frames.length - 1];
    const tail = tween(2, () => last[last.length - 1]);
    return [
      scene(split(0, 3), "0, 1, 3 이 차례로 콜 스택에 쌓입니다."),
      scene(split(3, 6), "4, 7, 5 가 이어서 스택 위로 쌓입니다."),
      scene(
        split(6, pushes.length),
        "2, 6 까지 쌓이면 8개 노드가 모두 스택에 있습니다."
      ),
      scene(
        [...split(pushes.length, evs.length), ...tail],
        "막다른 곳에서는 스택 맨 위부터 하나씩 빠집니다."
      ),
    ];
  },
};
