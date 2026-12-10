import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Tok = [number, number, string];
type St = {
  shown: number;
  hot?: number;
  bal: number | null;
  ap: number;
  ghost?: boolean;
  ok?: boolean;
  tok?: Tok[];
};

export const EVENTS: [string, number][] = [
  ["Opened", 0],
  ["+100", 100],
  ["-30", -30],
  ["+50", 50],
  ["-20", -20],
];
export const BALANCES = EVENTS.map((_, i) =>
  EVENTS.slice(0, i + 1).reduce((b, e) => b + e[1], 0)
);

const SX = (i: number) => 40 + i * 120;
const CX = (i: number) => SX(i) + 50;
const SCALE = 4.5;
const BX = 56;

function draw(st: St): string {
  let g = text(40, 14, "이벤트 로그", "sm b", "start");
  for (let i = 0; i < EVENTS.length; i++) {
    const on = i < st.shown;
    if (on) {
      if (st.hot === i) g += rect(SX(i), 22, 100, 36, "box", 6);
      g += arrow(CX(i), 60, CX(i), 108, "wire faint");
    }
    g +=
      rect(
        SX(i),
        22,
        100,
        36,
        on ? (st.hot === i ? "cmp" : "box") : "panel",
        6
      ) +
      (on ? text(CX(i), 44, "#" + (i + 1) + " " + EVENTS[i][0], "sm b") : "");
  }
  g += rect(
    40,
    110,
    600,
    124,
    st.bal === null ? "off" : st.ok ? "cmp" : "panel",
    8
  );
  g += text(56, 132, "프로젝션 잔액", "sm b", "start");
  g += text(
    624,
    132,
    st.bal === null ? "유실" : Math.round(st.bal),
    st.bal === null ? "b hot" : "b",
    "end"
  );
  g += rect(BX, 146, 568, 16, "panel", 4);
  if (st.bal !== null && st.bal > 0.5)
    g += rect(BX, 146, st.bal * SCALE, 16, "bluebox", 4);
  if (st.ghost) {
    const x = BX + 100 * SCALE;
    g +=
      line(x, 140, x, 168, "wire hot dash") +
      text(x, 182, "이전 100", "sm hot");
  }
  g += text(56, 220, "적용 " + st.ap + "/" + EVENTS.length, "sm mut", "start");
  st.tok?.forEach(([x, y, c]) => (g += circle(x, y, 6, c)));
  return g;
}

const sc = (steps: string[], caption: string, stepMs = 60): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

/** 로그 칸 i 의 이벤트 하나를 프로젝션에 적용: 점이 내려가고 막대가 차오른다. */
function fold(i: number, shown: number, ghost: boolean): string[] {
  const from = i ? BALANCES[i - 1] : 0;
  return [
    ...moveAlong(
      [
        [CX(i), 62],
        [CX(i), 124],
      ],
      3,
      (x, y) => draw({ shown, bal: from, ap: i, ghost, tok: [[x, y, "act"]] })
    ),
    ...tween(2, t =>
      draw({
        shown,
        hot: i,
        bal: lerp(from, BALANCES[i], t),
        ap: t === 1 ? i + 1 : i,
        ghost,
      })
    ),
  ];
}

export const viz: NetViz = {
  title: "이벤트 로그가 잔액 프로젝션을 만든다",
  label:
    "계좌 이벤트가 로그에 하나씩 쌓이며 잔액 프로젝션이 0, 100, 70, 120, 100 으로 갱신되고, 프로젝션을 잃으면 상태를 초기화한 뒤 로그를 1번부터 재생해 같은 100 을 다시 만드는 과정",
  W: 680,
  H: 244,
  scenes(): Scene[] {
    const n = EVENTS.length;
    const S1: string[] = [];
    for (let i = 0; i < n; i++) {
      const from = i ? BALANCES[i - 1] : 0;
      S1.push(
        ...moveAlong(
          [
            [660, 40],
            [CX(i), 40],
          ],
          4,
          (x, y) =>
            draw({ shown: i, bal: from, ap: i, tok: [[x, y, "bluebox"]] })
        ),
        draw({ shown: i + 1, hot: i, bal: from, ap: i }),
        ...fold(i, i + 1, false)
      );
    }
    const end = BALANCES[n - 1];
    const S2 = [
      ...tween(4, t => draw({ shown: n, bal: lerp(end, 0, t), ap: n })),
      draw({ shown: n, bal: null, ap: 0 }),
      draw({ shown: n, bal: null, ap: 0 }),
    ];
    const S3: string[] = [draw({ shown: n, bal: 0, ap: 0, ghost: true })];
    for (let i = 0; i < n; i++) S3.push(...fold(i, n, true));
    const fin = (ok: boolean) =>
      draw({ shown: n, bal: end, ap: n, ghost: true, ok });
    const S4 = [fin(true), fin(false), fin(true), fin(false), fin(true)];
    return [
      sc(S1, "이벤트가 하나 쌓일 때마다 프로젝션이 그 이벤트를 적용합니다."),
      sc(
        S2,
        "프로젝션을 잃거나 스키마가 바뀌어도 로그는 남아 상태를 초기화할 수 있습니다."
      ),
      sc(S3, "로그를 #1 부터 다시 재생하면 잔액이 0 에서 다시 쌓입니다."),
      {
        ...sc(
          S4,
          "같은 이벤트를 같은 순서로 재생해 이전과 같은 100 을 얻습니다.",
          130
        ),
      },
    ];
  },
};
