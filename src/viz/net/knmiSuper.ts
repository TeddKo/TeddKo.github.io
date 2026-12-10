import {
  arrow,
  circle,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
const WK: P = [190, 46];
const SW: P = [490, 46];
const FR: P = [340, 150];

/** 확인용: Frog.move() 가 super 로 고른 두 부모의 move() 를 이어서 부른 출력 순서. */
export function frogMove(): string[] {
  const out: string[] = [];
  const walker = { move: () => out.push("walk") };
  const swimmer = { move: () => out.push("swim") };
  const frog = {
    move() {
      walker.move();
      swimmer.move();
    },
  };
  frog.move();
  return out;
}

type F = {
  t?: number;
  hl?: P[];
  dot?: P;
  err?: boolean;
  override?: number;
  chips?: [P, P];
  label?: string;
  ret?: [number, number, string];
  tray?: string[];
};

const iface = (p: P, name: string, cls: string) =>
  rect(p[0] - 55, p[1] - 22, 110, 44, cls) +
  text(p[0], p[1] - 4, name, "b") +
  text(p[0], p[1] + 13, "move()", "sm mono mut");

const chipAt = (x: number, y: number, s: string, w: number) =>
  rect(x - w / 2, y - 10, w, 20, "bluebox", 5) +
  text(x, y + 4, s, "sm mono inv");

const TRAY = [535, 605];

function frame(f: F): string {
  const t = f.t ?? 1;
  const hl = f.hl ?? [];
  let g = "";
  const e = (a: P, b: P) =>
    arrow(
      a[0],
      a[1],
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      "wire"
    );
  g += e([305, 134], [225, 68]) + e([375, 134], [455, 68]);
  if (f.dot) g += circle(f.dot[0], f.dot[1], 6, "act");
  g += iface(WK, "Walker", hl.includes(WK) ? "cmp" : "box");
  g += iface(SW, "Swimmer", hl.includes(SW) ? "cmp" : "box");
  g +=
    rect(FR[0] - 50, FR[1] - 16, 100, 32, f.err ? "cmp" : "box") +
    text(FR[0], FR[1] + 4, "Frog", "b");
  g += rect(490, 170, 160, 70, "panel") + text(570, 234, "출력", "sm mut");
  (f.tray ?? []).forEach((s, i) => (g += chipAt(TRAY[i], 205, s, 44)));
  if (f.err) g += text(340, 206, "컴파일 오류", "sm b hot");
  if (f.override !== undefined)
    g +=
      rect(f.override - 38, 170, 76, 20, "act", 5) +
      text(f.override, 184, "override", "sm mono inv");
  if (f.label) g += f.label;
  f.chips?.forEach(c => (g += chipAt(c[0], c[1], "move()", 52)));
  if (f.ret) g += chipAt(f.ret[0], f.ret[1], f.ret[2], 44);
  return g;
}

const pt = (x: number, y: number): P => [x, y];

export const viz: NetViz = {
  title: "인터페이스 기본 구현이 충돌할 때 super 로 고르기",
  label:
    "Frog 가 Walker 와 Swimmer 의 move() 를 물려받아 충돌하고, override 안에서 super 로 구현을 골라 walk, swim 을 출력하는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const s1 = tween(6, k => frame({ t: k }));

    const mw = moveAlong(
      [
        [225, 76],
        [308, 116],
      ],
      8,
      pt
    );
    const ms = moveAlong(
      [
        [455, 76],
        [372, 116],
      ],
      8,
      pt
    );
    const CL: [P, P] = [
      [308, 116],
      [372, 116],
    ];
    const s2 = [
      ...mw.map((a, i) => frame({ chips: [a, ms[i]] })),
      ...tween(2, () => frame({ hl: [WK, SW], err: true, chips: CL })),
    ];

    const s3 = [
      ...moveAlong(
        [
          [40, 180],
          [340, 180],
        ],
        5,
        pt
      ).map(p => frame({ override: p[0], err: true, chips: CL })),
      frame({ override: 340 }),
    ];

    const lab = (x: number, s: string, anchor: "start" | "end") =>
      text(x, 120, s, "sm mono hot", anchor);
    const s4 = [
      ...moveAlong(
        [
          [340, 180],
          [340, 150],
          [305, 134],
          [225, 68],
          [190, 46],
        ],
        5,
        pt
      ).map(p =>
        frame({
          override: 340,
          dot: p,
          label: lab(232, "super<Walker>", "end"),
        })
      ),
      ...moveAlong(
        [
          [225, 68],
          [268, 118],
          [268, 205],
          [535, 205],
        ],
        6,
        pt
      ).map(p =>
        frame({
          override: 340,
          ret: [p[0], p[1], "walk"],
          label: lab(232, "super<Walker>", "end"),
        })
      ),
    ];
    const s5 = [
      ...moveAlong(
        [
          [340, 180],
          [340, 150],
          [375, 134],
          [455, 68],
          [490, 46],
        ],
        5,
        pt
      ).map(p =>
        frame({
          override: 340,
          dot: p,
          tray: ["walk"],
          label: lab(442, "super<Swimmer>", "start"),
        })
      ),
      ...moveAlong(
        [
          [455, 68],
          [414, 118],
          [414, 176],
          [605, 176],
          [605, 205],
        ],
        6,
        pt
      ).map(p =>
        frame({
          override: 340,
          tray: ["walk"],
          ret: [p[0], p[1], "swim"],
          label: lab(442, "super<Swimmer>", "start"),
        })
      ),
      frame({ override: 340, tray: frogMove() }),
    ];

    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 100,
      caption,
    });
    return [
      sc(s1, "Frog 에서 Walker 와 Swimmer 로 구현 화살표가 뻗습니다."),
      sc(
        s2,
        "Walker 와 Swimmer 의 move() 가 Frog 로 내려와 겹치고 컴파일 오류가 뜹니다."
      ),
      sc(s3, "override 칩이 Frog 로 들어오면 오류가 풀립니다."),
      sc(
        s4,
        "호출 점이 super<Walker> 를 따라 Walker 로 올라가고 walk 칩이 출력으로 내려옵니다."
      ),
      sc(
        s5,
        "이어서 super<Swimmer> 쪽으로 올라간 호출 점의 swim 칩이 출력에 이어집니다."
      ),
    ];
  },
};
