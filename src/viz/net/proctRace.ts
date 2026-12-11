import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { hold, pos, scene, type Pt } from "./proctKit.ts";
import { raceFrames } from "../process/raceFrames.ts";

type Who = "A" | "B";
type St = {
  counter: number;
  reg: Record<Who, number | null>;
  plus: Who | null;
  chip: { x: number; y: number; who: Who; v: number; op: string } | null;
  flash: boolean;
  lock: Who | "free" | "move";
  token: Pt | null;
  gate: boolean;
  wait: boolean;
  ghost: boolean;
};

const LANE_Y: Record<Who, number> = { A: 60, B: 190 };
const LANE_C: Record<Who, number> = { A: 90, B: 220 };
const CLS: Record<Who, "act" | "bluebox"> = { A: "act", B: "bluebox" };
const FROM_COUNTER = (w: Who): Pt[] => [
  [388, 150],
  [230, LANE_C[w] + (w === "A" ? 2 : -2)],
];
const TO_COUNTER = (w: Who): Pt[] => [...FROM_COUNTER(w)].reverse();
const GATE_X = 372;

/** 잠금 없이 두 스레드가 같은 값을 읽고 쓴 결과. 마지막 프레임이 갱신 손실이다. */
export const RACE = raceFrames();
/** 잠금으로 한 스레드씩 증가시킨 결과. */
export const SERIAL = [0, 1, 2];

function draw(s: St): string {
  let g = "";
  g += text(460, 120, "counter", "sm mut");
  g +=
    rect(400, 125, 120, 50, s.flash ? "cmp" : "box") +
    text(460, 157, s.counter, "h");
  if (s.ghost)
    g +=
      rect(545, 125, 90, 50, "soft") +
      text(590, 146, "기대값", "sm mut") +
      text(590, 164, "2", "b");
  if (s.ghost) g += text(460, 194, "덮어씀", "sm b hot");
  g += rect(400, 20, 120, 36, "panel", 6) + text(460, 43, "잠금", "b");
  if (s.lock === "free") g += circle(420, 38, 7, "box");
  if (s.gate) g += line(GATE_X, 112, GATE_X, 188, "wire ink");
  (["A", "B"] as Who[]).forEach(w => {
    const y = LANE_Y[w];
    const stuck = s.wait && w === "B";
    g += rect(20, y, 200, 60, stuck ? "off" : "panel", 8);
    g +=
      text(32, y + 28, "스레드 " + w, w === "A" ? "b hot" : "b blue", "start") +
      text(32, y + 46, stuck ? "대기" : "레지스터", "sm mut", "start");
    const v = s.reg[w];
    g +=
      v === null
        ? rect(144, y + 8, 64, 44, "soft", 6)
        : rect(144, y + 8, 64, 44, "box", 6) + text(176, y + 36, v, "h");
    if (s.plus === w)
      g += text(118, y + 34, "+1", w === "A" ? "b hot" : "b blue");
  });
  if (s.token)
    g +=
      circle(s.token[0], s.token[1], 11, "box") +
      text(s.token[0], s.token[1] + 4, "락", "sm b");
  if (s.chip)
    g +=
      circle(s.chip.x, s.chip.y, 10, CLS[s.chip.who]) +
      text(s.chip.x, s.chip.y + 4, s.chip.v, "sm b inv") +
      text(s.chip.x, s.chip.y - 15, s.chip.op, "sm mono mut");
  return g;
}

export const viz: NetViz = {
  title: "counter++ 두 번이 한 번으로 사라지는 순간",
  label:
    "두 스레드가 counter 0 을 읽고 각자 1 을 저장해 갱신이 사라지는 경쟁 조건, 그리고 잠금으로 순서를 세운 결과",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    let st: St = {
      counter: 0,
      reg: { A: null, B: null },
      plus: null,
      chip: null,
      flash: false,
      lock: "free",
      token: null,
      gate: false,
      wait: false,
      ghost: false,
    };
    const snap = (p: Partial<St> = {}) => draw((st = { ...st, ...p }));
    const rest = (n: number, p: Partial<St> = {}) =>
      hold(n, 0).map(() => snap(p));
    const reg = (w: Who, v: number | null) => ({ ...st.reg, [w]: v });
    const move = (
      pts: Pt[],
      n: number,
      w: Who,
      v: number,
      op: string,
      p: Partial<St> = {}
    ) =>
      tween(n, t => {
        const [x, y] = pos(pts, t);
        return snap({ chip: { x, y, who: w, v, op }, ...p });
      });
    const load = (w: Who, v: number, n = 6) => [
      ...move(FROM_COUNTER(w), n, w, v, "LOAD"),
      ...rest(1, { chip: null, reg: reg(w, v) }),
    ];
    const add = (w: Who, v: number) => [
      ...rest(1, { plus: w }),
      ...rest(2, { plus: w, reg: reg(w, v) }),
      ...rest(1, { plus: null }),
    ];
    const store = (w: Who, v: number, n = 6, p: Partial<St> = {}) => [
      ...move(TO_COUNTER(w), n, w, v, "STORE", p),
      ...rest(2, { chip: null, counter: v, flash: true, ...p }),
      ...rest(1, { flash: false, ...p }),
    ];

    const [, aLoad, bLoad, aAdd, aStore, bAdd, bStore] = RACE;
    const s1 = [
      ...rest(1),
      ...load("A", aLoad.reg.A!),
      ...load("B", bLoad.reg.B!),
    ];
    const s2 = [...add("A", aAdd.reg.A!), ...store("A", aStore.counter)];
    const s3 = [
      ...add("B", bAdd.reg.B!),
      ...store("B", bStore.counter),
      ...rest(3, { ghost: true, flash: true }),
      ...rest(2, { flash: false }),
    ];

    st = {
      counter: 0,
      reg: { A: null, B: null },
      plus: null,
      chip: null,
      flash: false,
      lock: "free",
      token: null,
      gate: false,
      wait: false,
      ghost: false,
    };
    const TOKEN_A: Pt[] = [
      [420, 38],
      [240, 38],
      [236, 84],
    ];
    const L1 = [
      ...rest(1),
      ...tween(5, t => {
        const [x, y] = pos(TOKEN_A, t);
        return snap({ lock: "move", token: [x, y], gate: true });
      }),
      ...rest(1, { wait: true }),
      ...load("A", SERIAL[0], 5),
    ];
    const s4 = [
      ...L1,
      ...add("A", SERIAL[1]),
      ...store("A", SERIAL[1], 5, { gate: true, wait: true }),
    ];

    const s5Pre = tween(9, t => {
      const [x, y] = pos(
        [
          [236, 84],
          [260, 38],
          [430, 38],
          [240, 38],
          [236, 214],
        ],
        t
      );
      return snap({ token: [x, y], gate: true, wait: true });
    });
    const s5 = [
      ...s5Pre,
      ...rest(1, { gate: false, wait: false }),
      ...load("B", SERIAL[1], 5),
      ...add("B", SERIAL[2]),
      ...store("B", SERIAL[2], 5),
      ...rest(3),
    ];
    return [
      scene(s1, "두 스레드가 각자 counter 를 읽는데 값이 모두 0 입니다."),
      scene(s2, "스레드 A 가 1 을 더해 counter 에 저장합니다."),
      scene(
        s3,
        "스레드 B 는 오래된 0 에 1 을 더해 저장하고 A 의 결과를 덮어씁니다."
      ),
      scene(
        s4,
        "잠금을 쥔 A 만 counter 를 읽고 더하고 쓰며 B 는 잠금이 풀리기를 기다립니다."
      ),
      scene(s5, "A 가 잠금을 놓으면 B 가 이어서 읽고 더하고 써서 2 가 됩니다."),
    ];
  },
};
