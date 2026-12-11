import { arrow, moveAlong, text, type NetViz, type Scene } from "./svg.ts";
import { chip, ushape } from "./stqKit.ts";

export type BEv =
  | { kind: "push"; i: number; ch: string }
  | { kind: "match"; i: number; ch: string; open: number }
  | { kind: "fail"; i: number; ch: string; top: string; open: number };

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

/** 여는 괄호는 쌓고 닫는 괄호는 맨 위와 짝을 맞춘다. 짝이 틀리면 거기서 멈춘다. */
export function trace(s: string): { events: BEv[]; ok: boolean; left: number } {
  const stack: { ch: string; i: number }[] = [];
  const events: BEv[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!PAIRS[ch]) {
      stack.push({ ch, i });
      events.push({ kind: "push", i, ch });
      continue;
    }
    const top = stack[stack.length - 1];
    if (!top || top.ch !== PAIRS[ch])
      return {
        events: [
          ...events,
          { kind: "fail", i, ch, top: top?.ch ?? "", open: top?.i ?? -1 },
        ],
        ok: false,
        left: stack.length,
      };
    stack.pop();
    events.push({ kind: "match", i, ch, open: top.i });
  }
  return { events, ok: stack.length === 0, left: stack.length };
}

const X = 500;
const LANE = 80;
const FL = 4;
const IY = 40;
const CH = (i: number) => 50 + 46 * i;
const cy = (k: number) => 212 - 30 * k;

type St = {
  input: string;
  stack: string[];
  done: number[];
  bad: number[];
  cur: number;
  note: string;
  mv: { x: number; y: number; v: string } | null;
  x?: number;
};

function draw(st: St): string {
  let g = ushape(X, 100, 228, 46);
  st.stack.forEach((v, k) => (g += chip(X, cy(k), v, "box", 44)));
  if (st.stack.length) {
    const y = cy(st.stack.length - 1);
    g +=
      arrow(404, y, 448, y, "wire ink") + text(398, y + 4, "top", "b", "end");
  }
  [...st.input].forEach((c, i) => {
    const cls = st.done.includes(i) ? "cmp" : "box";
    g += chip(CH(i), IY, c, cls, 36);
  });
  if (st.cur >= 0) g += arrow(CH(st.cur), 6, CH(st.cur), 22, "wire ink");
  if (st.note) g += text(230, 170, st.note, "b");
  if (st.x !== undefined) g += text(CH(st.x), 112, "✕", "b hot");
  if (st.mv) g += chip(st.mv.x, st.mv.y, st.mv.v, "act", 44);
  return g;
}

export const viz: NetViz = {
  title: "스택으로 괄호 짝을 검사하는 과정",
  label:
    "{[()]} 는 짝이 맞고 ([)] 는 )를 만난 시점에 맨 위가 [ 라서 짝이 맞지 않는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    const run = (
      input: string,
      from: number,
      to: number,
      init: St | null,
      caption: string
    ): [Scene, St] => {
      const { events } = trace(input);
      let st: St = init ?? {
        input,
        stack: [],
        done: [],
        bad: [],
        cur: -1,
        note: "",
        mv: null,
      };
      const steps: string[] = init ? [] : [draw(st)];
      const idx: number[] = [];
      for (const e of events.slice(from, to)) {
        if (e.kind === "push") {
          const path: [number, number][] = [
            [CH(e.i), IY],
            [CH(e.i), LANE],
            [X, LANE],
            [X, cy(st.stack.length)],
          ];
          const fl = moveAlong(path, FL, (x, y) =>
            draw({ ...st, cur: e.i, mv: { x, y, v: e.ch } })
          );
          st = { ...st, stack: [...st.stack, e.ch], cur: e.i, mv: null };
          idx.push(e.i);
          steps.push(...fl.slice(0, -1), draw(st));
        } else {
          const top = st.stack[st.stack.length - 1];
          const path: [number, number][] = [
            [X, cy(st.stack.length - 1)],
            [X, LANE],
            [CH(e.i), LANE],
          ];
          const popped = { ...st, stack: st.stack.slice(0, -1), cur: e.i };
          const fl = moveAlong(path, FL, (x, y) =>
            draw({ ...popped, mv: { x, y, v: top } })
          );
          if (e.kind === "match") {
            st = {
              ...popped,
              done: [...st.done, e.i, e.open],
              note: popped.stack.length ? "" : "스택이 비어 통과",
              mv: null,
            };
            steps.push(...fl.slice(0, -1), draw(st));
          } else {
            st = {
              ...popped,
              bad: [e.i],
              note: "짝이 맞지 않음",
              x: e.i,
              mv: { x: CH(e.i), y: LANE, v: top },
            };
            steps.push(...fl.slice(0, -1), draw(st));
          }
        }
      }
      return [{ svg: steps[steps.length - 1], steps, caption }, st];
    };
    const [s1, a] = run(
      "{[()]}",
      0,
      3,
      null,
      "여는 괄호 {, [, ( 가 차례로 스택에 쌓입니다."
    );
    const [s2] = run(
      "{[()]}",
      3,
      6,
      a,
      "닫는 괄호가 나올 때마다 맨 위 괄호와 짝을 맞춥니다."
    );
    const [s3, b] = run(
      "([)]",
      0,
      2,
      null,
      "다른 입력 ([)] 도 앞의 두 개는 쌓입니다."
    );
    const [s4] = run(
      "([)]",
      2,
      3,
      b,
      "닫는 ) 앞의 맨 위는 [ 라서 짝이 맞지 않습니다."
    );
    return [s1, s2, s3, s4];
  },
};
