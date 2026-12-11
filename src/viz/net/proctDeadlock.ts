import {
  arrow,
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { hold, pos, scene, type Pt } from "./proctKit.ts";

type T = 1 | 2;
type L = "A" | "B";
type Held = Record<L, T | 0>;
type Wait = { t: T; l: L; at: number }[];
type St = {
  held: Held;
  grow: number;
  waits: Wait;
  stuck: boolean;
  tags: number;
  spin: number | null;
  fix: boolean;
};

const TC: Record<T, Pt> = { 1: [150, 70], 2: [530, 230] };
const LC: Record<L, Pt> = { A: [150, 230], B: [530, 70] };
const CLS: Record<T, "act" | "bluebox"> = { 1: "act", 2: "bluebox" };
const WIRE: Record<T, string> = { 1: "hot", 2: "blue" };
/** 요청 점이 지나는 길(스레드 가장자리에서 락 가장자리까지). */
const REQ: Record<string, Pt[]> = {
  "1A": [
    [135, 98],
    [135, 200],
  ],
  "2B": [
    [520, 202],
    [520, 100],
  ],
  "1B": [
    [205, 60],
    [476, 60],
  ],
  "2A": [
    [476, 240],
    [205, 240],
  ],
};
/** 락을 잡은 스레드 쪽으로 향하는 화살표(락 → 스레드). */
const HELD: Record<string, [number, number, number, number]> = {
  A1: [165, 208, 165, 92],
  B2: [545, 92, 545, 208],
  B1: [476, 80, 197, 80],
  A2: [197, 220, 476, 220],
};
const TAGS: [string, number, number][] = [
  ["상호 배제", 150, 270],
  ["점유와 대기", 150, 36],
  ["비선점", 530, 36],
  ["순환 대기", 340, 154],
];
/** T1 → 락 B → T2 → 락 A → T1 로 요청선과 점유 화살표를 따라 한 바퀴 도는 길. */
export const CYCLE: Pt[] = [
  [205, 60],
  [466, 60],
  [466, 102],
  [545, 102],
  [545, 208],
  [466, 208],
  [466, 240],
  [205, 240],
  [205, 200],
  [165, 200],
  [165, 100],
  [205, 100],
  [205, 60],
];
/** 대기 중인 요청 점이 화살촉을 가리지 않게 멈추는 위치(길의 비율). */
const PARK = 0.85;

function draw(s: St, dots: { p: Pt; t: T }[] = []): string {
  let g = "";
  for (const l of ["A", "B"] as L[]) {
    const t = s.held[l];
    if (!t) continue;
    const [x1, y1, x2, y2] = HELD[l + t];
    const k = Math.min(1, s.grow);
    g += arrow(
      x1,
      y1,
      x1 + (x2 - x1) * k,
      y1 + (y2 - y1) * k,
      "wire " + WIRE[t]
    );
  }
  for (const w of s.waits) {
    const p = REQ[w.t + w.l];
    g += arrow(p[0][0], p[0][1], p[1][0], p[1][1], "wire dash " + WIRE[w.t]);
  }
  for (const t of [1, 2] as T[]) {
    const [x, y] = TC[t];
    g +=
      rect(x - 45, y - 20, 90, 40, s.stuck ? "off" : CLS[t]) +
      text(x, y + 4, "스레드 " + t, s.stuck ? "b" : "b inv");
  }
  for (const l of ["A", "B"] as L[]) {
    const [x, y] = LC[l];
    const t = s.held[l];
    g +=
      rect(x - 45, y - 20, 90, 40, t ? "cmp" : "box") +
      text(x + 8, y + 4, "락 " + l, "b");
    if (t) g += circle(x - 30, y, 6, CLS[t]);
  }
  for (const d of dots) g += circle(d.p[0], d.p[1], 7, CLS[d.t]);
  if (s.fix)
    g +=
      text(340, 154, "순환 대기", "sm mut") +
      line(304, 150, 376, 150, "wire ink");
  else
    TAGS.forEach(([n, x, y], i) => {
      const on = s.tags > i;
      g += text(x, y, n, on ? "b hot" : "sm mut");
    });
  if (s.spin !== null) {
    const [x, y] = pos(CYCLE, s.spin);
    g += circle(x, y, 7, "act");
  }
  return g;
}

export const viz: NetViz = {
  title: "두 스레드가 서로의 락을 기다리면",
  label:
    "스레드 1 이 락 A, 스레드 2 가 락 B 를 잡은 채 상대의 락을 요청해 순환 대기가 생기고, 잠금 순서를 맞추면 풀리는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const none: Held = { A: 0, B: 0 };
    let st: St = {
      held: none,
      grow: 1,
      waits: [],
      stuck: false,
      tags: 0,
      spin: null,
      fix: false,
    };
    const snap = (p: Partial<St> = {}, dots: { p: Pt; t: T }[] = []) =>
      draw((st = { ...st, ...p }), dots);
    const rest = (n: number, p: Partial<St> = {}) =>
      hold(n, 0).map(() => snap(p));
    const send = (keys: string[], n: number, p: Partial<St> = {}) =>
      tween(n, t =>
        snap(
          { ...p },
          keys.map(k => ({ p: pos(REQ[k], t), t: Number(k[0]) as T }))
        )
      );
    const grow = (held: Held, n = 3) => tween(n, t => snap({ held, grow: t }));

    const s1 = [
      ...rest(1),
      ...send(["1A", "2B"], 8),
      ...grow({ A: 1, B: 2 }),
      ...rest(2),
    ];

    const s2: string[] = [];
    {
      const hit = tween(8, t => t);
      const keys = ["1B", "2A"];
      for (const t of hit)
        s2.push(
          snap(
            { waits: [] },
            keys.map(k => ({ p: pos(REQ[k], t * PARK), t: Number(k[0]) as T }))
          )
        );
      const parked = keys.map(k => ({
        p: pos(REQ[k], PARK),
        t: Number(k[0]) as T,
      }));
      s2.push(
        snap(
          {
            waits: [
              { t: 1, l: "B", at: 1 },
              { t: 2, l: "A", at: 1 },
            ],
          },
          parked
        )
      );
      for (let i = 0; i < 3; i++) s2.push(snap({ stuck: i > 0 }, parked));
    }

    const parked = [pos(REQ["1B"], PARK), pos(REQ["2A"], PARK)];
    const s3: string[] = [];
    for (let k = 1; k <= 4; k++) {
      if (k < 4)
        s3.push(
          ...hold(3, 0).map(() =>
            snap({ tags: k }, [
              { p: parked[0], t: 1 },
              { p: parked[1], t: 2 },
            ])
          )
        );
      else
        s3.push(
          ...tween(18, t =>
            snap({ tags: 4, spin: t }, [
              { p: parked[0], t: 1 },
              { p: parked[1], t: 2 },
            ])
          )
        );
    }
    s3.push(
      snap({ spin: null }, [
        { p: parked[0], t: 1 },
        { p: parked[1], t: 2 },
      ])
    );

    st = {
      held: none,
      grow: 1,
      waits: [],
      stuck: false,
      tags: 0,
      spin: null,
      fix: false,
    };
    const s4 = [
      ...rest(1, { fix: true }),
      ...send(["1A", "2A"], 8),
      ...grow({ A: 1, B: 0 }),
      ...rest(1, { waits: [{ t: 2, l: "A", at: 1 }] }),
      ...send(["1B"], 8, { waits: [{ t: 2, l: "A", at: 1 }] }),
      ...grow({ A: 1, B: 1 }),
      ...rest(2, { waits: [{ t: 2, l: "A", at: 1 }] }),
    ];

    const s5 = [
      ...rest(2, { held: { A: 0, B: 0 }, waits: [{ t: 2, l: "A", at: 1 }] }),
      ...grow({ A: 2, B: 0 }),
      ...rest(1, { waits: [] }),
      ...send(["2B"], 8),
      ...grow({ A: 2, B: 2 }),
      ...rest(3),
    ];
    return [
      scene(s1, "스레드 1 이 락 A 를, 스레드 2 가 락 B 를 먼저 잡습니다."),
      scene(s2, "각자 상대가 쥔 락을 요청하자 둘 다 기다리며 멈춥니다."),
      scene(s3, "락을 쥔 채 서로의 락을 기다리는 순환이 만들어졌습니다."),
      scene(
        s4,
        "둘 다 락 A 를 먼저 잡도록 하면 스레드 2 는 A 앞에서 기다립니다."
      ),
      scene(s5, "스레드 1 이 락을 놓으면 스레드 2 가 A, B 순으로 잡습니다."),
    ];
  },
};
