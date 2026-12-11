import { stackFrames } from "../ds/stackFrames.ts";
import { arrow, moveAlong, text, type NetViz, type Scene } from "./svg.ts";
import { chip, ushape } from "./stqKit.ts";

export type Ev = {
  kind: "push" | "pop";
  v: number;
  before: number[];
  after: number[];
};

/** 스택 Frames 모델에서 items 길이가 바뀐 순간만 push/pop 사건으로 뽑는다. */
export function events(): Ev[] {
  const out: Ev[] = [];
  let prev: number[] = [];
  for (const f of stackFrames()) {
    if (f.items.length > prev.length)
      out.push({
        kind: "push",
        v: f.items[f.items.length - 1],
        before: prev,
        after: f.items,
      });
    else if (f.items.length < prev.length)
      out.push({
        kind: "pop",
        v: prev[prev.length - 1],
        before: prev,
        after: f.items,
      });
    prev = f.items;
  }
  return out;
}

const X = 340;
const LANE = 52;
const FL = 5;
const cy = (k: number) => 205 - 30 * k;
const SRC = (i: number) => 100 + 58 * i;
const OUT = (j: number) => 520 + 58 * j;

type St = {
  items: number[];
  next: number;
  outs: number[];
  mv: { x: number; y: number; v: number } | null;
};

function draw(st: St, pushes: number[]): string {
  let g = ushape(X, 66, 224, 58);
  st.items.forEach((v, k) => (g += chip(X, cy(k), v)));
  if (st.items.length) {
    const y = cy(st.items.length - 1);
    g +=
      arrow(240, y, 276, y, "wire ink") + text(234, y + 4, "top", "b", "end");
  }
  g += text(20, 33, "넣을 값", "sm mut", "start");
  pushes.forEach((v, i) => {
    if (i >= st.next) g += chip(SRC(i), 24, v, "off");
  });
  g += text(420, 33, "꺼낸 순서", "sm mut", "start");
  st.outs.forEach((v, j) => (g += chip(OUT(j), 24, v)));
  g += text(470, 214, "원소 수 " + st.items.length, "b", "start");
  if (st.mv) g += chip(st.mv.x, st.mv.y, st.mv.v, "act");
  return g;
}

export const viz: NetViz = {
  title: "스택에 넣고 빼는 순서",
  label: "스택에 4, 7, 2 를 넣고 하나를 꺼낸 뒤 9 를 넣고 두 번 꺼내는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    const evs = events();
    const pushes = evs.filter(e => e.kind === "push").map(e => e.v);
    let items: number[] = [];
    let next = 0;
    let outs: number[] = [];
    const still = () => draw({ items, next, outs, mv: null }, pushes);
    const play = (list: Ev[], caption: string, init = false): Scene => {
      const steps: string[] = init ? [still()] : [];
      for (const e of list) {
        if (e.kind === "push") {
          const path: [number, number][] = [
            [SRC(next), 24],
            [SRC(next), LANE],
            [X, LANE],
            [X, cy(items.length)],
          ];
          const fl = moveAlong(path, FL, (x, y) =>
            draw({ items, next: next + 1, outs, mv: { x, y, v: e.v } }, pushes)
          );
          items = e.after;
          next++;
          steps.push(...fl.slice(0, -1), still());
        } else {
          const path: [number, number][] = [
            [X, cy(e.before.length - 1)],
            [X, LANE],
            [OUT(outs.length), LANE],
            [OUT(outs.length), 24],
          ];
          items = e.after;
          const fl = moveAlong(path, FL, (x, y) =>
            draw({ items, next, outs, mv: { x, y, v: e.v } }, pushes)
          );
          outs = [...outs, e.v];
          steps.push(...fl.slice(0, -1), still());
        }
      }
      return { svg: steps[steps.length - 1], steps, caption };
    };
    return [
      play(evs.slice(0, 2), "4 와 7 이 차례로 맨 위에 놓입니다.", true),
      play(evs.slice(2, 3), "2 는 7 위에 놓이고 top 이 2 를 가리킵니다."),
      play(evs.slice(3, 4), "2 가 top 에서 빠져나가 꺼낸 순서로 옮겨 갑니다."),
      play(evs.slice(4, 5), "9 가 다시 맨 위에 놓입니다."),
      play(evs.slice(5, 6), "맨 위의 9 가 먼저 나옵니다."),
      play(evs.slice(6, 7), "다음 맨 위인 7 이 나오고 4 는 아래에 남습니다."),
    ];
  },
};
