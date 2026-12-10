import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
const A: P = [340, 42];
const B: P = [210, 118];
const C: P = [470, 118];
const D: P = [340, 194];
const CALLER: P = [340, 252];

/** 자식에서 부모로 향하는 상속 화살표: BA, CA, DB, DC. */
const E: [P, P][] = [
  [
    [230, 102],
    [320, 58],
  ],
  [
    [450, 102],
    [360, 58],
  ],
  [
    [322, 178],
    [230, 134],
  ],
  [
    [358, 178],
    [450, 134],
  ],
];

type F = {
  t: number[];
  cls?: string[];
  hl?: P[];
  under?: string;
  over?: string;
  wideD?: boolean;
};

const node = (p: P, label: string, cls: string) =>
  rect(p[0] - 40, p[1] - 16, 80, 32, cls) + text(p[0], p[1] + 4, label, "b");

const edge = (i: number, t: number, cls = "wire") => {
  if (t <= 0) return "";
  const [a, b] = E[i];
  return arrow(a[0], a[1], lerp(a[0], b[0], t), lerp(a[1], b[1], t), cls);
};

function frame(f: F): string {
  const hl = f.hl ?? [];
  const nd = (p: P, l: string) => node(p, l, hl.includes(p) ? "cmp" : "box");
  return (
    f.t.map((t, i) => edge(i, t, f.cls?.[i])).join("") +
    (f.under ?? "") +
    nd(A, "A") +
    nd(B, "B") +
    nd(C, "C") +
    (f.wideD
      ? rect(D[0] - 60, D[1] - 16, 120, 32, "cmp") +
        text(D[0], D[1] + 4, "D", "b")
      : nd(D, "D")) +
    text(A[0] + 48, A[1] + 4, "foo()", "sm mono mut", "start") +
    text(B[0] - 48, B[1] + 4, "override foo()", "sm mono mut", "end") +
    text(C[0] + 48, C[1] + 4, "override foo()", "sm mono mut", "start") +
    (f.over ?? "")
  );
}

const FULL = [1, 1, 1, 1];
const caller =
  rect(CALLER[0] - 40, CALLER[1] - 12, 80, 24, "soft") +
  text(CALLER[0], CALLER[1] + 4, "D().foo()", "sm mono");
const pt = (x: number, y: number): P => [x, y];
const dotsAt = (a: P, b: P) =>
  circle(a[0], a[1], 6, "act") + circle(b[0], b[1], 6, "act");

const chip = (x: number, y: number) =>
  rect(x - 17, y - 9, 34, 18, "bluebox", 4) + text(x, y + 4, "상태", "sm inv");

const P_: P = [190, 100];
const I: P[] = [
  [330, 100],
  [440, 100],
  [550, 100],
];
const D5: P = [340, 200];
const E5: [P, P][] = [
  [
    [320, 184],
    [215, 116],
  ],
  [
    [335, 184],
    [330, 116],
  ],
  [
    [350, 184],
    [430, 116],
  ],
  [
    [362, 184],
    [540, 116],
  ],
];

function frame5(t: number[]): string {
  let g =
    text(190, 24, "상속 1개", "sm mut") +
    text(440, 24, "구현 여러 개", "sm mut");
  t.forEach((v, i) => {
    if (v <= 0) return;
    const [a, b] = E5[i];
    g += arrow(
      a[0],
      a[1],
      lerp(a[0], b[0], v),
      lerp(a[1], b[1], v),
      i ? "wire blue dash" : "wire ink"
    );
  });
  g +=
    rect(D5[0] - 40, D5[1] - 16, 80, 32, "box") +
    text(D5[0], D5[1] + 4, "D", "b");
  g +=
    rect(P_[0] - 45, P_[1] - 16, 90, 32, "box") +
    text(P_[0], P_[1] + 4, "클래스", "b");
  I.forEach((p, i) => {
    const v = t[i + 1];
    if (v <= 0) return;
    const y = lerp(44, p[1], v);
    g +=
      rect(p[0] - 35, y - 16, 70, 32, "bluebox") +
      text(p[0], y + 4, "I" + (i + 1), "b inv");
  });
  return g;
}

export const viz: NetViz = {
  title: "다이아몬드 문제와 Kotlin 의 선택",
  label:
    "A 를 B 와 C 가 상속하고 D 가 둘을 상속할 때 foo() 호출과 상태가 갈라지는 모습, Kotlin 의 클래스 1개 상속과 인터페이스 여러 개 구현",
  W: 680,
  H: 272,
  scenes(): Scene[] {
    const hotCls = ["wire", "wire", "wire hot", "wire hot"];
    const s1 = [
      ...tween(4, k => frame({ t: [k, k, 0, 0] })),
      ...tween(4, k => frame({ t: [1, 1, k, k] })),
    ];

    const pb = moveAlong(
      [
        [340, 240],
        [340, 194],
        [322, 178],
        [230, 134],
        [210, 118],
      ],
      7,
      pt
    );
    const pc = moveAlong(
      [
        [340, 240],
        [340, 194],
        [358, 178],
        [450, 134],
        [470, 118],
      ],
      7,
      pt
    );
    const s2 = [
      ...pb.map((b, i) =>
        frame({ t: FULL, cls: hotCls, under: dotsAt(b, pc[i]), over: caller })
      ),
      ...tween(2, () =>
        frame({
          t: FULL,
          cls: hotCls,
          hl: [B, C],
          over: caller + text(396, 199, "?", "h hot"),
        })
      ),
    ];

    const c1 = moveAlong(
      [
        [340, 42],
        [320, 58],
        [230, 102],
        [210, 118],
        [230, 134],
        [322, 178],
        [312, 198],
      ],
      10,
      pt
    );
    const c2 = moveAlong(
      [
        [340, 42],
        [360, 58],
        [450, 102],
        [470, 118],
        [450, 134],
        [358, 178],
        [368, 198],
      ],
      10,
      pt
    );
    const s3 = [
      ...c1.map((a, i) =>
        frame({
          t: FULL,
          wideD: i >= 8,
          over: chip(a[0], a[1]) + chip(c2[i][0], c2[i][1]),
        })
      ),
      ...tween(2, () =>
        frame({
          t: FULL,
          wideD: true,
          over:
            chip(312, 198) +
            chip(368, 198) +
            text(412, 203, "한 벌? 두 벌?", "sm b hot", "start"),
        })
      ),
    ];

    const X = text(404, 160, "X", "h hot");
    const k4 = (t: number, bad: boolean, over = "") =>
      frame({
        t: [1, 1, 1, t],
        cls: [
          "wire faint",
          "wire faint",
          "wire ink",
          bad ? "wire hot dash" : "wire blue",
        ],
        over,
      });
    const s4 = [
      ...tween(4, k => k4(k, false)),
      ...tween(2, () => k4(1, true, X)),
      k4(0.67, false, X),
      k4(0.33, false, X),
      k4(0, false, X + text(418, 160, "컴파일 오류", "sm b hot", "start")),
    ];

    const s5 = [
      ...tween(2, k => frame5([k, 0, 0, 0])),
      ...tween(2, k => frame5([1, k, 0, 0])),
      ...tween(2, k => frame5([1, 1, k, 0])),
      ...tween(2, k => frame5([1, 1, 1, k])),
    ];

    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 90,
      caption,
    });
    return [
      sc(s1, "A 에서 B 와 C 로, 다시 D 로 상속 화살표가 자라 마름모가 됩니다."),
      sc(s2, "호출 점이 D 에서 B 와 C 로 동시에 올라갑니다."),
      sc(s3, "A 의 상태 칩이 B 와 C 두 경로로 D 안까지 내려옵니다."),
      sc(
        s4,
        "D 에서 두 번째 상위 클래스 C 로 향하는 화살표가 끊기고 컴파일 오류가 뜹니다."
      ),
      sc(
        s5,
        "클래스 상속선은 하나만 남고 인터페이스 I1 ~ I3 이 위에서 내려와 붙습니다."
      ),
    ];
  },
};
