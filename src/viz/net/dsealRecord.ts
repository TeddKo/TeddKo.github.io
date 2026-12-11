import {
  lerp,
  moveAlong,
  rect,
  circle,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { badge } from "./dsealKit.ts";

export type P = "Ok" | "Err" | "_";
export const COMBOS: [P, P][] = [
  ["Ok", "Ok"],
  ["Ok", "Err"],
  ["Err", "Ok"],
  ["Err", "Err"],
];
/** switch 의 케이스 둘. 둘째 케이스는 || 로 이은 패턴 두 개다. */
export const CASES: [P, P][][] = [
  [["Ok", "Ok"]],
  [
    ["Err", "_"],
    ["_", "Err"],
  ],
];

/** 어떤 패턴에도 걸리지 않는 (a, b) 조합. */
export const uncovered = (cases: [P, P][][]) =>
  COMBOS.filter(
    ([a, b]) =>
      !cases.some(alts =>
        alts.some(([x, y]) => (x === "_" || x === a) && (y === "_" || y === b))
      )
  );

const GX = [290, 410];
const GY = [60, 122];
const CW = 110;
const CH = 52;
const STEPS = 120;
const cx = (c: number) => GX[c] + CW / 2;
const cy = (r: number) => GY[r] + CH / 2;
const label = (p: [P, P]) => "(" + p[0] + ", " + p[1] + ")";
const caseLabel = (alts: [P, P][]) => alts.map(label).join(" || ");
const TAG_Y = [86, 146];
const TAG_CLS = ["cmp", "bluebox"];

type F = {
  chips: number;
  mv?: [number, number];
  b1?: number;
  b2?: number;
  b3?: number;
  alts?: number;
  tags: (number | "off")[];
  retreat?: boolean;
  ring?: boolean;
  verdict?: boolean;
};

function frame(f: F): string {
  const b1 = f.b1 ?? 0;
  const b2 = f.b2 ?? 0;
  const b3 = f.b3 ?? 0;
  const done = (b: number) => (f.retreat ? b > 0 : b >= 1);
  const shown: [P, P][][] = [
    done(b1) ? [CASES[0][0]] : [],
    done(b2) ? [CASES[1][0]] : [],
    done(b3) ? [CASES[1][1]] : [],
  ];
  const count = COMBOS.length - uncovered(shown).length;
  let g = text(115, 52, "케이스", "h") + text(350, 52, "(a, b) 조합", "h");
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++) g += rect(GX[c], GY[r], CW, CH, "panel", 6);
  if (b3 > 0)
    g += rect(GX[1], GY[0], CW, lerp(0, GY[1] + CH - GY[0], b3), "bluebox", 6);
  if (b2 > 0)
    g += rect(GX[0], GY[1], lerp(0, GX[1] + CW - GX[0], b2), CH, "bluebox", 6);
  if (b1 > 0) g += rect(GX[0], GY[0], lerp(0, CW, b1), CH, "cmp", 6);
  COMBOS.forEach((p, i) => {
    if (i >= f.chips) return;
    const [c, r] = [i % 2, Math.floor(i / 2)];
    const x = cx(c);
    const y = cy(r);
    g +=
      rect(x - 42, y - 11, 84, 22, "box", 5) + text(x, y + 4, label(p), "sm b");
  });
  if (f.mv) {
    const p = COMBOS[f.chips];
    g +=
      rect(f.mv[0] - 42, f.mv[1] - 11, 84, 22, "box", 5) +
      text(f.mv[0], f.mv[1] + 4, label(p), "sm b");
  }
  if (f.ring) g += rect(GX[1] - 3, GY[0] - 3, CW + 6, CH + 6, "wire hot", 8);
  CASES.forEach((alts, i) => {
    const t = f.tags[i];
    const cls = t === "off" ? "off" : t ? TAG_CLS[i] : "box";
    const shownAlts = i === 1 ? alts.slice(0, f.alts ?? 2) : alts;
    g +=
      rect(14, TAG_Y[i] - 16, 200, 32, cls, 6) +
      text(
        114,
        TAG_Y[i] + 4,
        caseLabel(shownAlts),
        "b" + (cls === "bluebox" ? " inv" : "")
      );
  });
  if (b1 > 0 && b1 < 1)
    g += circle(GX[0] + lerp(0, CW, b1), cy(0) - 19, 4, "box");
  if (b2 > 0 && b2 < 1)
    g += circle(GX[0] + lerp(0, GX[1] + CW - GX[0], b2), cy(1) - 19, 4, "box");
  if (b3 > 0 && b3 < 1)
    g += circle(GX[1] + 7, GY[0] + lerp(0, GY[1] + CH - GY[0], b3), 4, "box");
  g +=
    text(600, 100, "덮인 조합", "sm mut") +
    text(
      600,
      126,
      count + " / 4",
      "h" + (f.verdict && count < 4 ? " hot" : "")
    );
  if (f.verdict) g += badge(558, 150, count === 4);
  return g;
}

const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEPS,
  caption,
});

export const viz: NetViz = {
  title: "record 두 값의 조합을 케이스가 덮는 모습",
  label:
    "Result 두 값 (a, b) 의 네 조합 칸을 (Ok, Ok) 케이스와 (Err, _) || (_, Err) 케이스가 차례로 덮어 모두 채우고, || (_, Err) 패턴을 지우면 (Ok, Err) 칸이 비어 컴파일 오류가 난다",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const off: (number | "off")[] = [0, 0];

    const s1: string[] = [];
    COMBOS.forEach((_, i) => {
      const [c, r] = [i % 2, Math.floor(i / 2)];
      moveAlong(
        [
          [cx(c), 226],
          [cx(c), cy(r)],
        ],
        3,
        (x, y) => s1.push(frame({ chips: i, mv: [x, y], tags: off }))
      );
    });
    s1.push(frame({ chips: 4, tags: off }));
    scenes.push(
      sc(
        s1,
        "(a, b) 가 가질 수 있는 네 가지 조합이 아래에서 올라와 칸마다 놓입니다."
      )
    );

    const s2: string[] = [];
    tween(6, t => s2.push(frame({ chips: 4, b1: t, tags: [1, 0] })));
    scenes.push(sc(s2, "(Ok, Ok) 케이스가 왼쪽 위 칸 하나를 채웁니다."));

    const s3: string[] = [];
    tween(7, t => s3.push(frame({ chips: 4, b1: 1, b2: t, tags: [1, 1] })));
    scenes.push(sc(s3, "(Err, _) 패턴이 Err 행의 두 칸을 한꺼번에 채웁니다."));

    const s4: string[] = [];
    tween(6, t =>
      s4.push(frame({ chips: 4, b1: 1, b2: 1, b3: t, tags: [1, 1] }))
    );
    scenes.push(
      sc(
        s4,
        "|| 로 이은 (_, Err) 패턴이 Err 열을 내려가며 (Ok, Err) 칸까지 채워 네 칸이 모두 덮입니다."
      )
    );

    const s5: string[] = [];
    const rest = {
      chips: 4,
      b1: 1,
      b2: 1,
      alts: 1,
      tags: [1, 1] as (number | "off")[],
    };
    tween(4, t => s5.push(frame({ ...rest, b3: 1 - t, retreat: true })));
    s5.push(frame({ ...rest, verdict: true, ring: true }));
    s5.push(frame({ ...rest, verdict: true, ring: true }));
    scenes.push(
      sc(
        s5,
        "|| (_, Err) 패턴을 지우면 (Ok, Err) 칸이 비어 컴파일 오류가 납니다."
      )
    );
    return scenes;
  },
};
