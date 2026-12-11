import {
  arrow,
  lerp,
  moveAlong,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";

export const CAPN = 6;
export const START = ["A", "B", "C", "D"];
export const OPS = ["-", "-", "-", "E", "F", "G"];

export type Step = {
  op: string;
  shift: { v: string; x: number }[];
  moves: number;
  mark: { v: string; x: number }[];
  head: number;
  tail: number;
  full: boolean;
};

/** 같은 연산열을 앞으로 당기는 배열과 head 만 올리는 배열에 적용해 단계별 상태를 만든다. */
export function simulate(): Step[] {
  let shift = START.map((v, x) => ({ v, x }));
  let mark = START.map((v, x) => ({ v, x }));
  let head = 0;
  let tail = START.length;
  let moves = 0;
  return OPS.map(op => {
    let full = false;
    if (op === "-") {
      shift = shift.slice(1).map(c => ({ v: c.v, x: c.x - 1 }));
      moves += shift.length;
      mark = mark.slice(1);
      head++;
    } else {
      shift = [...shift, { v: op, x: shift.length }];
      if (tail < CAPN) {
        mark = [...mark, { v: op, x: tail }];
        tail++;
      } else full = true;
    }
    return { op, shift, moves, mark, head, tail, full };
  });
}

const SX = (i: number) => 196 + 58 * i;
const OUT = (j: number) => 44 + 44 * j;
const R1 = 60;
const R2 = 170;
const FL = 5;

type Row = {
  cells: { v: string; x: number }[];
  mv: { x: number; y: number; v: string } | null;
};
type St = {
  a: Row;
  b: Row;
  moves: number;
  head: number;
  tail: number;
  outs: string[];
  bad: boolean;
};

function row(y: number, r: Row): string {
  let g = "";
  for (let i = 0; i < CAPN; i++) g += chip(SX(i), y, "", "off", 52, 30);
  r.cells.forEach(c => (g += chip(SX(c.x), y, c.v, "box", 52)));
  return g;
}

function draw(st: St): string {
  let g = text(170, R1 - 26, "하나 꺼낼 때마다 당기기", "sm mut", "start");
  g += text(512, R1 - 26, "이동 " + st.moves, "sm b", "end");
  g += text(170, R2 - 26, "head 만 이동", "sm mut", "start");
  if (st.bad) g += text(512, R2 - 26, "넣을 칸 없음 ✕", "sm b", "end");
  g += text(44, R1 - 26, "꺼낸 값", "sm mut", "start");
  g += text(44, R2 - 26, "꺼낸 값", "sm mut", "start");
  g += row(R1, st.a) + row(R2, st.b);
  st.outs.forEach((v, j) => {
    g += chip(OUT(j), R1, v, "box", 36) + chip(OUT(j), R2, v, "box", 36);
  });
  const hx = SX(st.head) - 14;
  const tx = SX(st.tail) + 14;
  g +=
    arrow(hx, R2 + 44, hx, R2 + 20, "wire ink") +
    text(hx, R2 + 58, "head", "sm b") +
    arrow(tx, R2 + 44, tx, R2 + 20, "wire blue") +
    text(tx, R2 + 58, "tail", "sm b blue");
  if (st.a.mv) g += chip(st.a.mv.x, st.a.mv.y, st.a.mv.v, "act", 36);
  if (st.b.mv) g += chip(st.b.mv.x, st.b.mv.y, st.b.mv.v, "act", 36);
  return g;
}

export const viz: NetViz = {
  title: "배열 큐에서 꺼낼 때 앞쪽 칸을 처리하는 두 방식",
  label:
    "A~D 가 든 배열 큐에서 세 개를 꺼내고 E, F, G 를 넣을 때 두 방식의 차이",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    const sim = simulate();
    let a: { v: string; x: number }[] = START.map((v, x) => ({ v, x }));
    let b = a;
    let moves = 0;
    let head = 0;
    let tail = START.length;
    let outs: string[] = [];
    let bad = false;
    const still = () =>
      draw({
        a: { cells: a, mv: null },
        b: { cells: b, mv: null },
        moves,
        head,
        tail,
        outs,
        bad,
      });
    const play = (
      from: number,
      to: number,
      caption: string,
      init = false
    ): Scene => {
      const steps: string[] = init ? [still()] : [];
      for (const s of sim.slice(from, to)) {
        if (s.op === "-") {
          const v = a[0].v;
          const ox = OUT(outs.length);
          const pa: [number, number][] = [
            [SX(0), R1],
            [ox, R1],
          ];
          const pb: [number, number][] = [
            [SX(0), R2],
            [ox, R2],
          ];
          const fa = moveAlong(pa, FL, (x, y) => ({ x, y }));
          const fb = moveAlong(pb, FL, (x, y) => ({ x, y }));
          const prevA = a.slice(1);
          const fl = fa.map((p, i) => {
            const t = (i + 1) / FL;
            return draw({
              a: {
                cells: prevA.map(c => ({ v: c.v, x: lerp(c.x, c.x - 1, t) })),
                mv: { ...p, v },
              },
              b: { cells: b.slice(1), mv: { ...fb[i], v } },
              moves,
              head: lerp(head, head + 1, t),
              tail,
              outs,
              bad,
            });
          });
          a = prevA.map(c => ({ v: c.v, x: c.x - 1 }));
          b = b.slice(1);
          moves = s.moves;
          head++;
          outs = [...outs, v];
          steps.push(...fl.slice(0, -1), still());
        } else {
          const ca = a.length;
          const pa: [number, number][] = [
            [600, R1],
            [SX(ca), R1],
          ];
          const okB = !s.full;
          const pb: [number, number][] = okB
            ? [
                [600, R2],
                [SX(tail), R2],
              ]
            : [
                [600, R2],
                [SX(CAPN - 1) + 50, R2],
                [600, R2],
              ];
          const fa = moveAlong(pa, FL, (x, y) => ({ x, y }));
          const fb = moveAlong(pb, okB ? FL : FL + 3, (x, y) => ({ x, y }));
          const n = fb.length;
          const fl = fb.map((p, i) => {
            const t = (i + 1) / n;
            const pa2 = fa[Math.min(FL - 1, Math.floor(t * FL))];
            return draw({
              a: { cells: a, mv: i === n - 1 ? null : { ...pa2, v: s.op } },
              b: { cells: b, mv: i === n - 1 ? null : { ...p, v: s.op } },
              moves,
              head,
              tail: okB ? lerp(tail, tail + 1, t) : tail,
              outs,
              bad: bad || (!okB && t > 0.5),
            });
          });
          a = s.shift;
          if (okB) {
            b = s.mark;
            tail++;
          } else bad = true;
          steps.push(...fl.slice(0, -1), still());
        }
      }
      return { svg: steps[steps.length - 1], steps, caption, stepMs: 165 };
    };
    return [
      play(
        0,
        1,
        "예시 배열 큐(용량 6)에서 A 를 꺼내면 위쪽은 B, C, D 가 한 칸씩 당겨지고 아래쪽은 head 만 한 칸 이동합니다.",
        true
      ),
      play(
        1,
        3,
        "B, C 를 꺼내도 아래쪽은 head 만 움직이고 위쪽은 이동 횟수가 쌓입니다."
      ),
      play(3, 5, "E, F 를 넣으면 아래쪽 tail 이 배열 끝에 닿습니다."),
      play(
        5,
        6,
        "G 는 위쪽에는 들어가지만 아래쪽은 앞 빈 칸이 있어도 넣지 못합니다."
      ),
    ];
  },
};
