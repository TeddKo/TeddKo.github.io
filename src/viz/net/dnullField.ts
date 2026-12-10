import { line, rect, text, moveAlong, type NetViz } from "./svg.ts";
import {
  box,
  hold,
  leg,
  nul,
  pill,
  scene,
  type Chip,
  type Pt,
} from "./dnullKit.ts";

const SLOT: Pt = [130, 100];
const GATE = 260;
const GB: Pt = [395, 100];
const ACC = 580;
const EXT: Pt = [80, 218];
const SAME: Pt = [250, 218];
const WALL_Y = 168;
const READ_END = ACC - 58;

/** 3.2 이상에서 필드가 승격되려면 private 이면서 final 이어야 한다. */
export const promotable = (isPrivate: boolean, isFinal: boolean) =>
  isPrivate && isFinal;

type F = {
  slot: Chip;
  walls?: { priv: boolean; fin: boolean };
  writer1?: boolean;
  local?: Chip;
  lbox?: boolean;
  gb?: "idle" | "on";
  gate?: "cmp";
  chips?: [number, number, Chip, string?][];
  badAcc?: boolean;
  okAcc?: boolean;
  xAt?: Pt;
};

const chipOf = (x: number, y: number, c: Chip) =>
  c[0] === null ? nul(x, y) : pill(x, y, c[0], c[1]);

const frame = (f: F) => {
  let g =
    text(SLOT[0], 62, "bio", "b") +
    rect(SLOT[0] - 58, SLOT[1] - 20, 116, 40, "panel", 6) +
    rect(GATE - 7, 70, 14, 60, f.gate ?? "box", 4) +
    text(GATE, 148, "null 검사", "sm b") +
    box(ACC, 100, 70, 30, "접근", f.badAcc ? "off" : f.okAcc ? "cmp" : "box");
  if (f.gb)
    g += box(
      GB[0],
      GB[1],
      120,
      30,
      "getter 재정의",
      f.gb === "on" ? "cmp" : "soft"
    );
  if (f.local || f.lbox)
    g += text(310, 12, "지역 변수", "sm b") + rect(255, 17, 110, 26, "soft", 6);
  if (f.writer1) g += box(SAME[0], SAME[1], 120, 30, "다른 코드");
  if (f.walls) {
    g +=
      box(EXT[0], EXT[1], 120, 30, "다른 라이브러리") +
      box(SAME[0], SAME[1], 120, 30, "같은 라이브러리");
    g +=
      line(
        30,
        WALL_Y,
        130,
        WALL_Y,
        f.walls.priv ? "wire ink" : "wire faint dash"
      ) +
      text(30, 156, "private", f.walls.priv ? "sm b" : "sm mut", "start") +
      line(
        180,
        WALL_Y,
        260,
        WALL_Y,
        f.walls.fin ? "wire ink" : "wire faint dash"
      ) +
      text(180, 156, "final", f.walls.fin ? "sm b" : "sm mut", "start");
  }
  g += chipOf(SLOT[0], SLOT[1], f.slot);
  if (f.local) g += chipOf(310, 30, f.local);
  for (const [x, y, c, t] of f.chips ?? []) {
    g += chipOf(x, y, c);
    if (t) g += text(x, y - 18, t, "sm b " + (t === "String" ? "blue" : "mut"));
  }
  if (f.xAt) g += text(f.xAt[0], f.xAt[1], "X", "h mut");
  return g;
};

const D: Chip = ["dart"];
const N: Chip = [null];

const lit = (x: number) => (x > GATE - 25 ? ("cmp" as const) : undefined);
const detour: Pt[] = [
  [SLOT[0] + 66, 100],
  [SLOT[0] + 92, 52],
  [ACC - 80, 52],
  [READ_END, 100],
];

export const viz: NetViz = {
  title: "필드는 검사한 뒤에도 값이 바뀔 수 있다",
  label:
    "필드를 null 검사한 뒤 다른 코드가 값을 바꾸는 흐름과 private final 필드만 승격되는 조건",
  W: 680,
  H: 250,
  scenes() {
    const tagOf = (w: { priv: boolean; fin: boolean }) =>
      promotable(w.priv, w.fin) ? "String" : "String?";
    const to = (p: Pt, q: Pt, n: number, g: (x: number, y: number) => string) =>
      leg(p, q, n, g);

    const s1 = [
      ...to([SLOT[0] + 66, 100], [GATE - 30, 100], 4, (x, y) =>
        frame({ slot: D, writer1: true, chips: [[x, y, D, "String?"]] })
      ),
      frame({
        slot: D,
        writer1: true,
        gate: "cmp",
        chips: [[GATE - 30, 100, D, "String?"]],
      }),
      ...to([SAME[0], 200], [SLOT[0] + 20, 126], 3, (x, y) =>
        frame({ slot: D, writer1: true, gate: "cmp", chips: [[x, y, N]] })
      ),
      frame({ slot: N, writer1: true, gate: "cmp" }),
      ...moveAlong(detour, 8, (x, y) =>
        frame({
          slot: N,
          writer1: true,
          gate: "cmp",
          chips: [[x, y, N, "String?"]],
        })
      ),
      ...hold(
        3,
        frame({
          slot: N,
          writer1: true,
          gate: "cmp",
          badAcc: true,
          chips: [[READ_END, 100, N, "String?"]],
          xAt: [ACC, 76],
        })
      ),
    ];

    const s2 = [
      ...to([SLOT[0] + 66, 90], [285, 32], 4, (x, y) =>
        frame({ slot: D, writer1: true, lbox: true, chips: [[x, y, D]] })
      ),
      ...to([SAME[0], 200], [SLOT[0] + 20, 126], 3, (x, y) =>
        frame({ slot: D, local: D, writer1: true, chips: [[x, y, N]] })
      ),
      frame({ slot: N, local: D, writer1: true }),
      ...moveAlong(
        [
          [310, 52],
          [GATE, 100],
          [READ_END, 100],
        ],
        6,
        (x, y) =>
          frame({
            slot: N,
            local: D,
            writer1: true,
            gate: lit(x),
            chips: [[x, y, D]],
          })
      ),
      ...hold(
        2,
        frame({
          slot: N,
          local: D,
          writer1: true,
          gate: "cmp",
          okAcc: true,
          chips: [[READ_END, 100, D]],
        })
      ),
    ];

    const w3 = { priv: true, fin: true };
    const f3 = { walls: w3, slot: D };
    const s3 = [
      frame(f3),
      ...moveAlong(
        [
          [118, 204],
          [118, 180],
        ],
        3,
        (x, y) => frame({ ...f3, chips: [[x, y, N]] })
      ),
      ...hold(2, frame({ ...f3, chips: [[118, 180, N]], xAt: [118, 150] })),
      ...moveAlong(
        [
          [118, 180],
          [118, 204],
        ],
        3,
        (x, y) => frame({ ...f3, chips: [[x, y, N]] })
      ),
      ...moveAlong(
        [
          [245, 204],
          [245, 180],
        ],
        3,
        (x, y) => frame({ ...f3, chips: [[x, y, N]] })
      ),
      ...hold(2, frame({ ...f3, chips: [[245, 180, N]], xAt: [245, 150] })),
      ...moveAlong(
        [
          [245, 180],
          [245, 204],
        ],
        3,
        (x, y) => frame({ ...f3, chips: [[x, y, N]] })
      ),
      ...moveAlong(
        [
          [SLOT[0] + 66, 100],
          [READ_END, 100],
        ],
        6,
        (x, y) => frame({ ...f3, gate: lit(x), chips: [[x, y, D, tagOf(w3)]] })
      ),
      ...hold(
        2,
        frame({
          ...f3,
          gate: "cmp",
          chips: [[READ_END, 100, D, tagOf(w3)]],
          okAcc: true,
        })
      ),
    ];

    const w4 = { priv: false, fin: true };
    const f4 = { walls: w4, slot: D };
    const s4 = [
      frame({ ...f4, gb: "idle" }),
      ...moveAlong(
        [
          [150, 218],
          [170, 190],
          [GB[0], 190],
          [GB[0], 132],
        ],
        7,
        (x, y) =>
          frame({ ...f4, gb: "idle", chips: [[x, y, ["getter", "act"]]] })
      ),
      frame({ ...f4, gb: "on" }),
      ...moveAlong(
        [
          [SLOT[0] + 66, 100],
          [GB[0] - 84, 100],
        ],
        6,
        (x, y) =>
          frame({
            ...f4,
            gb: "on",
            gate: lit(x),
            chips: [[x, y, D, tagOf(w4)]],
          })
      ),
      ...moveAlong(
        [
          [GB[0] + 84, 100],
          [READ_END, 100],
        ],
        3,
        (x, y) =>
          frame({ ...f4, gb: "on", gate: "cmp", chips: [[x, y, N, tagOf(w4)]] })
      ),
      ...hold(
        3,
        frame({
          ...f4,
          gb: "on",
          gate: "cmp",
          badAcc: true,
          chips: [[READ_END, 100, N, tagOf(w4)]],
          xAt: [ACC, 76],
        })
      ),
    ];

    const w5 = { priv: true, fin: false };
    const f5 = { walls: w5, slot: D };
    const s5 = [
      frame(f5),
      ...to([SLOT[0] + 66, 100], [GATE - 30, 100], 4, (x, y) =>
        frame({ ...f5, chips: [[x, y, D, tagOf(w5)]] })
      ),
      frame({ ...f5, gate: "cmp", chips: [[GATE - 30, 100, D, tagOf(w5)]] }),
      ...moveAlong(
        [
          [245, 204],
          [245, 134],
          [150, 128],
        ],
        6,
        (x, y) => frame({ ...f5, gate: "cmp", chips: [[x, y, N]] })
      ),
      frame({ walls: w5, slot: N, gate: "cmp" }),
      ...moveAlong(detour, 8, (x, y) =>
        frame({
          walls: w5,
          slot: N,
          gate: "cmp",
          chips: [[x, y, N, tagOf(w5)]],
        })
      ),
      ...hold(
        3,
        frame({
          walls: w5,
          slot: N,
          gate: "cmp",
          badAcc: true,
          chips: [[READ_END, 100, N, tagOf(w5)]],
          xAt: [ACC, 76],
        })
      ),
    ];

    return [
      scene(
        s1,
        "검사를 통과한 직후 다른 코드가 값을 null 로 바꾸면 접근이 실패합니다.",
        45
      ),
      scene(
        s2,
        "지역 변수에 복사해 두면 필드가 바뀌어도 복사본은 그대로입니다.",
        45
      ),
      scene(
        s3,
        "private 벽과 final 벽이 모두 있으면 바깥 쓰기가 막혀 승격됩니다.",
        45
      ),
      scene(
        s4,
        "public 필드는 다른 라이브러리가 getter 로 재정의해 두 번째 읽기에서 null 을 돌려줄 수 있습니다.",
        45
      ),
      scene(
        s5,
        "final 이 아니면 같은 라이브러리의 코드가 검사 뒤에 값을 바꿉니다.",
        45
      ),
    ];
  },
};
