import { arrow, moveAlong, rect, text, type NetViz } from "./svg.ts";
import {
  chipAt,
  pill,
  hold,
  nul,
  scene,
  tagPill,
  type Chip,
  type Pt,
} from "./dnullKit.ts";

const SRC: Pt = [90, 115];
const GATE: Pt = [320, 115];
const RES: Pt = [550, 115];

type F = {
  gate: string;
  slot: Chip;
  mv?: [number, number, Chip];
  res?: Chip;
  rtag?: string;
  gcls?: string;
  hotX?: boolean;
  under?: string;
  noRes?: boolean;
};

const frame = (f: F) =>
  text(SRC[0], 75, "name", "b") +
  rect(SRC[0] - 48, SRC[1] - 22, 96, 44, "panel", 6) +
  text(SRC[0], 152, "String?", "sm mut") +
  arrow(138, 115, 282, 115, "wire") +
  (f.noRes ? "" : arrow(358, 115, 502, 115, "wire")) +
  rect(GATE[0] - 28, GATE[1] - 28, 56, 56, f.gcls ?? "box", 8) +
  text(GATE[0], 75, f.gate, "h") +
  (f.noRes
    ? ""
    : text(RES[0], 75, "결과", "b") +
      rect(RES[0] - 48, RES[1] - 22, 96, 44, "panel", 6)) +
  (f.rtag && !f.noRes ? text(RES[0], 152, f.rtag, "sm mut") : "") +
  (f.under ? tagPill(GATE[0], 198, f.under) : "") +
  chipAt(SRC[0], SRC[1], f.slot) +
  (f.res ? chipAt(RES[0], RES[1], f.res) : "") +
  (f.hotX ? text(GATE[0] + 44, 109, "X", "h mut") : "") +
  (f.mv ? chipAt(f.mv[0], f.mv[1], f.mv[2]) : "");

const DART: Chip = ["dart"];
const NUL: Chip = [null];
const L: Pt = [SRC[0], 115];

/** 값이 변수에서 게이트를 지나 결과로 가는 한 번의 실행. */
const pass = (
  base: Omit<F, "slot" | "mv" | "res">,
  slot: Chip,
  path: Pt[],
  n: number,
  chip: (x: number) => Chip,
  res: Chip
) => [
  ...moveAlong(path, n, (x, y) =>
    frame({ ...base, slot, mv: [x, y, chip(x)] })
  ),
  frame({ ...base, slot, res }),
];

export const viz: NetViz = {
  title: "null 일 수 있는 값을 다루는 연산자",
  label:
    "?. ?? ! ??= 연산자에 null 이 들어올 때 값이 지나가거나 건너뛰거나 예외가 나는 흐름",
  W: 680,
  H: 225,
  scenes() {
    const base = (g: string, t: string) => ({ gate: g, rtag: t });

    const b1 = base("?.", "int?");
    const s1 = [
      ...pass(
        b1,
        DART,
        [L, [GATE[0], 115], RES],
        6,
        x => (x < GATE[0] ? DART : ["4", "act"]),
        ["4", "act"]
      ),
      frame({ ...b1, slot: NUL }),
      ...pass(
        b1,
        NUL,
        [
          L,
          [GATE[0] - 60, 115],
          [GATE[0] - 30, 172],
          [GATE[0] + 30, 172],
          [GATE[0] + 60, 115],
          RES,
        ],
        9,
        () => NUL,
        NUL
      ),
    ];

    const b2 = { ...base("??", "String"), under: "unknown" };
    const s2 = [
      ...pass(b2, DART, [L, [GATE[0], 115], RES], 6, () => DART, DART),
      frame({ ...b2, slot: NUL }),
      ...moveAlong([L, [GATE[0] - 76, 115]], 3, (x, y) =>
        frame({ ...b2, slot: NUL, mv: [x, y, NUL] })
      ),
      ...moveAlong(
        [[GATE[0], 198], [GATE[0], 115], RES],
        6,
        (x, y) =>
          frame({ ...b2, slot: NUL, mv: [x, y, ["unknown", "act"]] }) +
          nul(GATE[0] - 76, 115)
      ),
      frame({ ...b2, slot: NUL, res: ["unknown", "act"] }) +
        nul(GATE[0] - 76, 115),
    ];

    const b3 = base("!", "String");
    const s3 = [
      ...pass(b3, DART, [L, [GATE[0], 115], RES], 6, () => DART, DART),
      frame({ ...b3, slot: NUL }),
      ...moveAlong([L, [GATE[0], 115]], 5, (x, y) =>
        frame({ ...b3, slot: NUL, mv: [x, y, NUL] })
      ),
      ...hold(
        3,
        frame({
          ...b3,
          slot: NUL,
          mv: [GATE[0], 115, NUL],
          gcls: "off",
          hotX: true,
        })
      ),
    ];

    const b4 = { gate: "??=", noRes: true, under: "default" };
    const s4 = [
      ...moveAlong([L, [GATE[0], 115], L], 6, (x, y) =>
        frame({ ...b4, slot: DART, mv: [x, y, DART] })
      ),
      frame({ ...b4, slot: NUL }),
      ...moveAlong([L, [GATE[0], 115]], 4, (x, y) =>
        frame({ ...b4, slot: NUL, mv: [x, y, NUL] })
      ),
      ...moveAlong([[GATE[0], 198], L], 6, (x, y) =>
        frame({ ...b4, slot: NUL, gcls: "cmp", mv: [x, y, ["default", "act"]] })
      ),
      frame({ ...b4, slot: ["default", "act"] }),
    ];

    const LA = 55;
    const LB = 150;
    const lanes = (cy: number, chip: string, extra = "", hot = false) =>
      rect(30, 20, 620, 72, "panel", 8) +
      rect(30, 115, 620, 72, "panel", 8) +
      text(46, 38, "컴파일 시점", "sm mut", "start") +
      text(46, 133, "런타임", "sm mut", "start") +
      rect(300, cy - 20, 80, 40, hot ? "off" : "box", 6) +
      text(340, cy + 4, "null 검사", "b") +
      chip +
      extra;
    const bang = (x: number, y: number) => pill(x, y, "!", "act");
    const s5 = [
      ...moveAlong(
        [
          [70, LA],
          [270, LA],
        ],
        5,
        x => lanes(LA, nul(x, LA))
      ),
      ...hold(2, lanes(LA, nul(270, LA), text(270, 33, "X", "h mut"), true)),
      ...moveAlong(
        [
          [620, LA],
          [404, LA],
        ],
        4,
        (x, y) => lanes(LA, "", bang(x, y))
      ),
      ...moveAlong(
        [
          [404, LA],
          [404, LB],
        ],
        4,
        (_, y) => lanes(y, "", bang(404, y))
      ),
      ...moveAlong(
        [
          [70, LB],
          [270, LB],
        ],
        5,
        (x, y) => lanes(LB, nul(x, y), bang(404, LB))
      ),
      ...hold(
        3,
        lanes(
          LB,
          nul(270, LB),
          bang(404, LB) +
            text(270, 128, "X", "h mut") +
            text(445, 154, "예외", "sm b mut", "start"),
          true
        )
      ),
    ];

    return [
      scene(s1, "?. 는 null 이면 접근을 건너뛰고 결과도 null 입니다."),
      scene(s2, "?? 는 왼쪽이 null 일 때 오른쪽 값을 씁니다."),
      scene(s3, "null 이 ! 에 닿으면 막히지 않고 예외가 납니다."),
      scene(s4, "??= 는 변수가 null 일 때만 대입합니다."),
      scene(
        s5,
        "! 를 쓰면 null 검사가 컴파일 시점에서 런타임으로 옮겨 갑니다."
      ),
    ];
  },
};
