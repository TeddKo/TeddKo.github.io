import { line, rect, text, moveAlong, type NetViz } from "./svg.ts";
import { box, hold, nul, pill, scene, type Pt } from "./dnullKit.ts";

const Y = 125;
const GATE = 230;
const ZONE0 = 250;
const A1 = 390;
const A2 = 570;
const X0 = 125;
const HOP = Y - 36;

/** if 블록 안(검사 직후부터 블록 끝 전까지)에서만 String 으로 승격된다. */
export const tagAt = (x: number, blockEnd: number | null) =>
  x >= GATE && (blockEnd === null || x < blockEnd) ? "String" : "String?";

/** null 칩은 위치와 상관없이 String? 이다. */
export const chipTag = (
  v: "dart" | "null",
  x: number,
  blockEnd: number | null
) => (v === "null" ? "String?" : tagAt(x, blockEnd));

type F = {
  blockEnd: number | null;
  chip?: [number, number, "dart" | "null"];
  gate?: "cmp" | "off";
  ok1?: boolean;
  ok2?: boolean;
  bad2?: boolean;
  exit?: boolean;
  xGate?: boolean;
};

const chipOf = (f: F) => {
  if (!f.chip) return "";
  const [x, y, v] = f.chip;
  const t = chipTag(v, x, f.blockEnd);
  const cls = "sm b " + (t === "String" ? "blue" : "mut");
  return (
    (v === "dart" ? pill(x, y, "dart") : nul(x, y)) +
    text(x, Math.min(y - 18, 80), t, cls)
  );
};

const frame = (f: F) => {
  const zEnd = f.blockEnd ?? 650;
  let g =
    rect(ZONE0, 88, zEnd - ZONE0, 74, "cmp", 8) +
    text(
      (ZONE0 + zEnd) / 2 - (f.blockEnd ? 60 : 0),
      172,
      "승격 구간",
      "sm hot"
    ) +
    box(60, Y, 80, 44, "name") +
    text(60, Y + 40, "String?", "sm mut") +
    line(100, Y, GATE - 7, Y, "wire") +
    rect(GATE - 7, 90, 14, 70, f.gate ?? "box", 4) +
    text(GATE, 190, "null 검사", "sm b");
  if (f.blockEnd)
    g +=
      line(zEnd, 80, zEnd, 165, "wire dash") +
      text(zEnd + 10, 172, "블록 끝", "sm mut", "start");
  else g += box(GATE, 18, 70, 26, "return", f.exit ? "cmp" : "box");
  g +=
    box(A1, Y, 70, 30, "접근", f.ok1 ? "cmp" : "box") +
    box(A2, Y, 70, 30, "접근", f.bad2 ? "off" : f.ok2 ? "cmp" : "box");
  if (f.ok1) g += pill(A1 + 52, Y, "4", "act");
  if (f.ok2) g += pill(A2 + 52, Y, "4", "act");
  if (f.bad2)
    g += text(A2, 100, "X", "h mut") + text(A2, 162, "컴파일 오류", "sm b mut");
  if (f.xGate) g += text(GATE, 80, "X", "h mut");
  return g + chipOf(f);
};

const run = (f: Omit<F, "chip">, pts: Pt[], n: number, v: "dart" | "null") =>
  moveAlong(pts, n, (x, y) => frame({ ...f, chip: [x, y, v] }));

const hop: Pt[] = [
  [A1 - 55, Y],
  [A1 - 35, HOP],
  [A2 - 75, HOP],
  [A2 - 58, Y],
];

export const viz: NetViz = {
  title: "null 검사 뒤에 변수의 타입이 좁혀지는 구간",
  label:
    "null 검사를 통과한 구간에서 String? 변수가 String 으로 승격되고 구간을 벗어나면 되돌아가는 흐름",
  W: 680,
  H: 215,
  scenes() {
    const e = 470;
    const open = (x: number) => (x > GATE - 20 ? "cmp" : undefined);

    const s1 = [
      ...moveAlong(
        [
          [X0, Y],
          [GATE + 50, Y],
        ],
        5,
        (x, y) => frame({ blockEnd: e, gate: open(x), chip: [x, y, "dart"] })
      ),
      ...run(
        { blockEnd: e },
        [
          [X0, Y],
          [GATE - 26, Y],
        ],
        4,
        "null"
      ),
      ...hold(
        3,
        frame({
          blockEnd: e,
          gate: "off",
          xGate: true,
          chip: [GATE - 26, Y, "null"],
        })
      ),
      ...run(
        { blockEnd: e },
        [
          [GATE - 26, Y],
          [X0, Y],
        ],
        3,
        "null"
      ),
    ];

    const s2 = [
      ...moveAlong(
        [
          [X0, Y],
          [A1 - 55, Y],
        ],
        7,
        (x, y) => frame({ blockEnd: e, gate: open(x), chip: [x, y, "dart"] })
      ),
      ...hold(
        2,
        frame({
          blockEnd: e,
          gate: "cmp",
          ok1: true,
          chip: [A1 - 55, Y, "dart"],
        })
      ),
    ];

    const s3 = [
      ...moveAlong(hop, 7, (x, y) =>
        frame({ blockEnd: e, gate: "cmp", ok1: true, chip: [x, y, "dart"] })
      ),
      ...hold(
        3,
        frame({
          blockEnd: e,
          gate: "cmp",
          ok1: true,
          bad2: true,
          chip: [A2 - 58, Y, "dart"],
        })
      ),
    ];

    const s4 = [
      ...moveAlong(
        [
          [X0, Y],
          [GATE, Y],
          [GATE, 66],
        ],
        6,
        (x, y) => frame({ blockEnd: null, chip: [x, y, "null"] })
      ),
      ...hold(
        2,
        frame({ blockEnd: null, exit: true, chip: [GATE, 66, "null"] })
      ),
      ...moveAlong(
        [
          [X0, Y],
          [A1 - 55, Y],
        ],
        5,
        (x, y) => frame({ blockEnd: null, gate: open(x), chip: [x, y, "dart"] })
      ),
      frame({
        blockEnd: null,
        gate: "cmp",
        ok1: true,
        chip: [A1 - 55, Y, "dart"],
      }),
      ...moveAlong(hop, 5, (x, y) =>
        frame({ blockEnd: null, gate: "cmp", ok1: true, chip: [x, y, "dart"] })
      ),
      ...hold(
        2,
        frame({
          blockEnd: null,
          gate: "cmp",
          ok1: true,
          ok2: true,
          chip: [A2 - 58, Y, "dart"],
        })
      ),
    ];

    return [
      scene(
        s1,
        "name 은 String? 이라 null 이 담길 수 있지만 null 검사는 null 을 통과시키지 않습니다.",
        120
      ),
      scene(
        s2,
        "null 검사를 통과한 구간에서 name 은 String 으로 승격됩니다.",
        120
      ),
      scene(
        s3,
        "블록을 벗어나면 name 은 다시 String? 이라 name.length 는 컴파일 오류입니다.",
        120
      ),
      scene(
        s4,
        "null 이면 return 하는 패턴에서는 그 아래가 전부 String 입니다.",
        120
      ),
    ];
  },
};
