import { moveAlong, text, type NetViz, type Scene } from "./svg.ts";
import { chip, ushape } from "./stqKit.ts";

export type Edit = { undo: string[]; redo: string[] };
export type UEv =
  | { kind: "do"; a: string; after: Edit }
  | { kind: "undo"; a: string; after: Edit };

/** 동작은 undo 에 쌓고, 취소하면 undo 에서 redo 로 옮기며, 새 동작이 들어오면 redo 를 비운다. */
export function simulate(ops: string[]): UEv[] {
  let undo: string[] = [];
  let redo: string[] = [];
  const out: UEv[] = [];
  for (const o of ops) {
    if (o === "<") {
      const a = undo[undo.length - 1];
      undo = undo.slice(0, -1);
      redo = [...redo, a];
      out.push({ kind: "undo", a, after: { undo, redo } });
    } else {
      undo = [...undo, o];
      redo = [];
      out.push({ kind: "do", a: o, after: { undo, redo } });
    }
  }
  return out;
}

export const OPS = ["A", "B", "C", "<", "<", "D"];

const XU = 190;
const XR = 490;
const LANE = 40;
const FL = 5;
const cy = (k: number) => 208 - 30 * k;

type St = {
  undo: string[];
  redo: string[];
  mv: { x: number; y: number; v: string }[];
};

function draw(st: St): string {
  let g = ushape(XU, 84, 226, 46) + ushape(XR, 84, 226, 46);
  g += text(XU, 248, "undo", "h") + text(XR, 248, "redo", "h");
  st.undo.forEach((v, k) => (g += chip(XU, cy(k), "동작 " + v, "box", 72)));
  st.redo.forEach((v, k) => (g += chip(XR, cy(k), "동작 " + v, "box", 72)));
  st.mv.forEach(m => (g += chip(m.x, m.y, "동작 " + m.v, "act", 72)));
  return g;
}

export const viz: NetViz = {
  title: "스택 두 개로 만든 실행 취소",
  label:
    "동작을 undo 스택에 쌓고 취소하면 redo 로 옮기며 새 동작이 오면 redo 를 비우는 과정",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    const evs = simulate(OPS);
    let cur: Edit = { undo: [], redo: [] };
    const still = () => draw({ ...cur, mv: [] });
    const play = (list: UEv[], caption: string, init = false): Scene => {
      const steps: string[] = init ? [still()] : [];
      for (const e of list) {
        if (e.kind === "do") {
          const path: [number, number][] = [
            [60, LANE],
            [XU, LANE],
            [XU, cy(cur.undo.length)],
          ];
          const fl = moveAlong(path, FL, (x, y) =>
            draw({ ...cur, mv: [{ x, y, v: e.a }] })
          );
          const hadRedo = cur.redo.length;
          cur = { undo: e.after.undo, redo: cur.redo };
          steps.push(...fl.slice(0, -1), still());
          if (hadRedo) {
            const old = cur.redo;
            const out = moveAlong(
              [
                [XR, 0],
                [660, 0],
              ],
              FL,
              x =>
                draw({
                  undo: cur.undo,
                  redo: [],
                  mv: old.map((v, k) => ({ x, y: cy(k), v })),
                })
            );
            cur = e.after;
            steps.push(...out.slice(0, -1), still());
          } else cur = e.after;
        } else {
          const path: [number, number][] = [
            [XU, cy(cur.undo.length - 1)],
            [XU, LANE],
            [XR, LANE],
            [XR, cy(cur.redo.length)],
          ];
          const rest = { undo: e.after.undo, redo: cur.redo };
          const fl = moveAlong(path, FL, (x, y) =>
            draw({ ...rest, mv: [{ x, y, v: e.a }] })
          );
          cur = e.after;
          steps.push(...fl.slice(0, -1), still());
        }
      }
      return { svg: steps[steps.length - 1], steps, caption };
    };
    return [
      play(evs.slice(0, 2), "동작 A, B 가 차례로 undo 에 쌓입니다.", true),
      play(evs.slice(2, 3), "동작 C 도 undo 맨 위에 쌓입니다."),
      play(evs.slice(3, 4), "취소하면 undo 맨 위의 C 가 redo 로 옮겨 갑니다."),
      play(evs.slice(4, 5), "한 번 더 취소하면 B 가 redo 위에 쌓입니다."),
      play(
        evs.slice(5, 6),
        "새 동작 D 가 undo 에 쌓이고 redo 의 C, B 가 사라집니다."
      ),
    ];
  },
};
