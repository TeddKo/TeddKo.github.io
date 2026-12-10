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
type Mode = "inherit" | "delegate";
const pt = (x: number, y: number): P => [x, y];

/** 확인용: 같은 greet() 를 상속과 위임으로 실행했을 때 내부 name() 이 가는 곳. */
class Base {
  name() {
    return "base";
  }
  greet() {
    return "hi " + this.name();
  }
}
class DerivedInherit extends Base {
  name() {
    return "derived";
  }
}
class DerivedDelegate {
  b: Base;
  constructor(b: Base) {
    this.b = b;
  }
  name() {
    return "derived";
  }
  greet() {
    return this.b.greet();
  }
}
export function greet(mode: Mode): string {
  return mode === "inherit"
    ? new DerivedInherit().greet()
    : new DerivedDelegate(new Base()).greet();
}

const G = 90;
const NM = 225;
const COL = 157;
const PX = [10, 345];

type F = {
  t?: number;
  cmp?: string[];
  dot?: P;
  chip?: [number, number, string, number];
};

const chipBox = (x: number, y: number, s: string, cls: string) =>
  rect(x - 38, y - 12, 76, 24, cls, 5) + text(x, y + 4, s, "sm mono");

function panel(m: number, f: F): string {
  const px = PX[m];
  const del = m === 1;
  const cmp = f.cmp ?? [];
  const c = (k: string) => (cmp.includes(k) ? "cmp" : "box");
  let g =
    rect(px, 24, 325, 238, "panel", 8) +
    text(px + 162, 44, del ? "위임" : "상속이라면", "h");
  const t = f.t ?? 1;
  if (t > 0)
    g +=
      arrow(
        px + 162,
        160,
        px + 162,
        160 + (120 - 160) * t,
        del ? "wire dash" : "wire"
      ) + text(px + 250, 150, del ? "by b" : "상속", "sm mut", "start");
  g +=
    rect(px + 24, 58, 277, 60, "panel") +
    text(px + 36, 74, del ? "b: Base" : "Base", "sm b mut", "start");
  g +=
    chipBox(px + G, 100, "greet()", c("bg")) +
    chipBox(px + NM, 100, "name()", c("bn"));
  g +=
    rect(px + 24, 160, 277, 60, "panel") +
    text(px + 36, 176, "Derived", "sm b mut", "start");
  g += del
    ? chipBox(px + G, 202, "greet()", c("dg"))
    : rect(px + G - 38, 190, 76, 24, "soft", 5) +
      text(px + G, 206, "greet()", "sm mono mut");
  g += chipBox(px + NM, 202, "name()", c("dn"));
  g +=
    rect(px + G - 38, 232, 76, 22, "soft", 5) + text(px + G, 247, "호출", "sm");
  if (f.dot) g += circle(f.dot[0], f.dot[1], 6, "act");
  if (f.chip)
    g +=
      rect(
        f.chip[0] - f.chip[3] / 2,
        f.chip[1] - 11,
        f.chip[3],
        22,
        "bluebox",
        5
      ) + text(f.chip[0], f.chip[1] + 4, f.chip[2], "sm mono inv");
  return g;
}

export const viz: NetViz = {
  title: "상속과 위임에서 greet() 안의 name() 이 가는 곳",
  label:
    "Derived 가 name() 만 재정의했을 때 상속이면 hi derived, Base 객체에 by 로 위임하면 hi base 가 나오는 호출 경로",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const draw = (a: F, b: F) => panel(0, a) + panel(1, b);
    const s1 = [
      ...tween(3, k => draw({ t: k }, { t: k })),
      draw({ cmp: ["dn"] }, { cmp: ["dn"] }),
      draw({}, {}),
      draw({ cmp: ["dn"] }, { cmp: ["dn"] }),
    ];

    const pa = (m: number) =>
      moveAlong(
        m === 0
          ? [
              [PX[0] + G, 232],
              [PX[0] + G, 118],
            ]
          : [
              [PX[1] + G, 232],
              [PX[1] + G, 202],
              [PX[1] + G, 118],
            ],
        8,
        pt
      );
    const a0 = pa(0);
    const a1 = pa(1);
    const s2 = [
      ...a0.map((p, i) =>
        draw({ dot: p }, { dot: a1[i], cmp: i >= 4 && i <= 6 ? ["dg"] : [] })
      ),
      draw({ cmp: ["bg"] }, { cmp: ["bg"] }),
    ];

    const b0 = moveAlong(
      [
        [PX[0] + G + 30, 114],
        [PX[0] + NM, 184],
      ],
      6,
      pt
    );
    const b1 = moveAlong(
      [
        [PX[1] + G + 42, 100],
        [PX[1] + NM - 42, 100],
      ],
      6,
      pt
    );
    const s3 = [
      ...b0.map((p, i) =>
        draw({ dot: p, cmp: ["bg"] }, { dot: b1[i], cmp: ["bg"] })
      ),
      draw({ cmp: ["bg", "dn"] }, { cmp: ["bg", "bn"] }),
    ];

    const rin = greet("inherit");
    const rde = greet("delegate");
    const sm = (s: string) => (s.length > 8 ? 72 : s.length > 5 ? 56 : 44);
    const part = (r: string) => r.slice(3);
    const hold: [F, F] = [{ cmp: ["dn"] }, { cmp: ["bn"] }];
    const l1a = moveAlong(
      [
        [PX[0] + NM, 176],
        [PX[0] + NM, 128],
        [PX[0] + COL, 128],
      ],
      5,
      pt
    );
    const l1b = moveAlong(
      [
        [PX[1] + NM - 60, 100],
        [PX[1] + COL, 100],
        [PX[1] + COL, 128],
      ],
      5,
      pt
    );
    const l2a = moveAlong(
      [
        [PX[0] + COL, 128],
        [PX[0] + COL, 243],
        [PX[0] + 200, 243],
      ],
      8,
      pt
    );
    const l2b = moveAlong(
      [
        [PX[1] + COL, 128],
        [PX[1] + COL, 243],
        [PX[1] + 200, 243],
      ],
      8,
      pt
    );
    const s4 = [
      ...l1a.map((p, i) =>
        draw(
          { ...hold[0], chip: [p[0], p[1], part(rin), sm(part(rin))] },
          {
            ...hold[1],
            chip: [l1b[i][0], l1b[i][1], part(rde), sm(part(rde))],
          }
        )
      ),
      ...l2a.map((p, i) =>
        draw(
          { ...hold[0], chip: [p[0], p[1], rin, sm(rin)] },
          { ...hold[1], chip: [l2b[i][0], l2b[i][1], rde, sm(rde)] }
        )
      ),
    ];

    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 135,
      caption,
    });
    return [
      sc(
        s1,
        "Derived 는 name() 만 재정의하고 왼쪽은 Base 를 상속, 오른쪽은 Base 객체에 by 로 위임합니다."
      ),
      sc(s2, "greet() 호출은 Derived 를 거쳐 Base 의 greet() 에서 실행됩니다."),
      sc(
        s3,
        "greet() 안의 name() 호출이 상속에서는 Derived 로 내려가고 위임에서는 Base 안에 머뭅니다."
      ),
      sc(s4, "그래서 상속은 " + rin + ", 위임은 " + rde + " 를 돌려줍니다."),
    ];
  },
};
