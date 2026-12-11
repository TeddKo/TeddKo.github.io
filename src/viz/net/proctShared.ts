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

type Chip = { x: number; y: number; c: "act" | "bluebox"; l: string };
type St = {
  lit: number;
  stack: [number, number];
  heap: boolean;
  reg: [boolean, boolean];
  chip: Chip | null;
  wall: boolean;
  strip: boolean;
  b: boolean;
};

export const SHARED = ["코드", "데이터/BSS", "열린 파일", "힙"];
export const OWN = ["스택", "레지스터 + PC"];
const SX = [22, 120, 218, 316];
const COL = [22, 232];
const B_BOXES: [string, number, number][] = [
  ["힙", 465, 72],
  ["코드", 565, 72],
  ["데이터/BSS", 465, 112],
  ["스택", 565, 112],
];

const WRITE: Pt[] = [
  [78, 128],
  [78, 121],
  [362, 121],
  [362, 114],
];
const READ: Pt[] = [
  [362, 114],
  [362, 121],
  [288, 121],
  [288, 128],
];
const OUT: Pt[] = [
  [418, 88],
  [449, 88],
];
const IPC: Pt[] = [
  [362, 62],
  [362, 18],
  [512, 18],
  [512, 62],
];

function draw(s: St): string {
  let g =
    rect(10, 6, 660, 24, s.strip ? "cmp" : "panel", 6) +
    text(24, 22, "운영체제 · IPC", "sm mut", "start");
  g +=
    rect(10, 40, 430, 250, "panel", 8) +
    text(24, 62, "프로세스 A", "h", "start");
  g +=
    text(430, 62, "공유 영역", "sm mut", "end") +
    text(430, 132, "스레드마다", "sm mut", "end");
  SHARED.forEach((n, i) => {
    g += rect(SX[i], 72, 92, 32, s.lit > i ? "cmp" : "box");
    g +=
      i < 3
        ? text(SX[i] + 46, 92, n, "b")
        : text(SX[i] + 16, 92, n, "b", "start");
  });
  if (s.heap)
    g +=
      rect(SX[3] + 62, 76, 24, 24, "box", 4) + text(SX[3] + 74, 92, "7", "b");
  for (let t = 0; t < 2; t++) {
    const x = COL[t];
    const col = t ? "bluebox" : "act";
    g +=
      rect(x + 8, 140, 96, 26, col) +
      text(x + 56, 157, "스레드 " + (t + 1), "b inv");
    g +=
      rect(x + 8, 176, 96, 40, "box") +
      text(x + 16, 193, "레지스터", "sm", "start") +
      text(x + 16, 209, "+ PC", "sm", "start");
    g += s.reg[t]
      ? rect(x + 70, 184, 24, 24, col, 4) + text(x + 82, 200, "7", "b inv")
      : rect(x + 70, 184, 24, 24, "soft", 4);
    g +=
      rect(x + 118, 140, 72, 140, "panel") +
      text(x + 154, 156, OWN[0], "sm mut");
    for (let i = 0; i < s.stack[t]; i++)
      g += rect(x + 124, 252 - 28 * i, 60, 24, col, 4);
  }
  g +=
    rect(455, 40, 215, 160, "panel", 8) +
    text(662, 62, "프로세스 B", "h", "end");
  B_BOXES.forEach(([n, x, y]) => {
    g += rect(x, y, 95, 32, s.b && n === "힙" ? "cmp" : "box");
    g +=
      n === "힙"
        ? text(x + 16, y + 20, n, "b", "start")
        : text(x + 47, y + 20, n, "b");
  });
  g += rect(465, 152, 195, 32, "box") + text(562, 172, OWN[1], "b");
  if (s.b)
    g += rect(465 + 62, 76, 24, 24, "box", 4) + text(465 + 74, 92, "7", "b");
  if (s.wall)
    g +=
      line(447, 40, 447, 200, "wire ink") +
      text(455, 216, "접근 불가", "sm b", "start");
  if (s.chip)
    g +=
      circle(s.chip.x, s.chip.y, 10, s.chip.c) +
      text(s.chip.x, s.chip.y + 4, s.chip.l, "sm b inv");
  return g;
}

export const viz: NetViz = {
  title: "스레드가 공유하는 것과 따로 갖는 것",
  label:
    "한 프로세스의 두 스레드가 힙을 함께 쓰고 스택과 레지스터는 따로 가지며, 다른 프로세스는 운영체제를 거쳐야 하는 구조",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    let st: St = {
      lit: 0,
      stack: [0, 0],
      heap: false,
      reg: [false, false],
      chip: null,
      wall: false,
      strip: false,
      b: false,
    };
    const snap = (p: Partial<St> = {}) => draw((st = { ...st, ...p }));
    const mv = (pts: Pt[], n: number, c: Chip["c"], p: Partial<St> = {}) =>
      tween(n, t => {
        const [x, y] = pos(pts, t);
        return snap({ chip: { x, y, c, l: "7" }, ...p });
      });
    const rest = (n: number, p: Partial<St> = {}) =>
      hold(n, 0).map(() => snap(p));

    const s1 = [...rest(2)];
    for (const k of [1, 2, 3, 4]) s1.push(...rest(3, { lit: k }));
    const s2 = [
      ...mv(WRITE, 8, "act"),
      ...rest(2, { chip: null, heap: true }),
      ...mv(READ, 8, "bluebox"),
      ...rest(2, { chip: null, reg: [false, true] }),
    ];
    const s3: string[] = [];
    for (let i = 1; i <= 3; i++)
      s3.push(...rest(2, { stack: [i, st.stack[1]] }));
    for (let i = 1; i <= 2; i++) s3.push(...rest(2, { stack: [3, i] }));
    const s4 = [
      ...mv(OUT, 5, "act"),
      ...rest(3, { wall: true }),
      ...mv([...OUT].reverse(), 5, "act", { wall: true }),
      ...rest(2, { chip: null }),
    ];
    const s5 = [
      ...mv(IPC, 9, "act", { wall: false, strip: true }),
      ...rest(3, { chip: null, strip: false, b: true }),
    ];
    return [
      scene(
        s1,
        "코드, 데이터, 열린 파일, 힙은 같은 프로세스의 두 스레드가 함께 쓰고 스택과 레지스터는 스레드마다 따로 있습니다."
      ),
      scene(s2, "스레드 1 이 힙에 쓴 값을 스레드 2 가 바로 읽습니다."),
      scene(s3, "두 스레드의 스택은 서로 다른 깊이로 쌓입니다."),
      scene(s4, "다른 프로세스의 메모리에는 직접 닿지 않습니다."),
      scene(
        s5,
        "운영체제가 제공하는 통신 수단을 거치면 값이 프로세스 B 로 넘어갑니다."
      ),
    ];
  },
};
