import {
  arrow,
  circle,
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const RF = 3;
export const quorum = (rf: number) => Math.floor(rf / 2) + 1;
/** 읽기와 쓰기 일관성 수준의 합이 RF 보다 크면 읽기 집합이 최신 쓰기 집합과 겹친다. */
export const overlaps = (w: number, r: number, rf: number) => w + r > rf;

type Pt = [number, number];
type Rep = { v: string; cls: string };
type Dot = { p: Pt; cls: string; v?: string };

const RX = [70, 290, 510];
const TOP = (i: number): Pt => [RX[i] + 50, 106];
const CL: Pt = [340, 56];
const V1: Rep = { v: "v1", cls: "box" };
const V2: Rep = { v: "v2", cls: "cmp" };
const OLD: Rep = { v: "v1", cls: "off" };
const pt = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

const dot = ({ p, cls, v }: Dot) =>
  circle(p[0], p[1], v ? 11 : 6, cls) +
  (v ? text(p[0], p[1] + 4, v, "sm b" + (cls === "off" ? "" : " inv")) : "");

function frame(reps: Rep[], dots: Dot[], note = "", got = "") {
  let g =
    text(16, 24, "RF=3 복제본 3개", "h", "start") +
    rect(290, 16, 100, 32, "box", 6) +
    text(340, 37, "클라이언트", "b");
  reps.forEach((r, i) => {
    g +=
      line(340, 50, RX[i] + 50, 108, "wire faint") +
      rect(RX[i], 110, 100, 56, r.cls, 6) +
      text(
        RX[i] + 50,
        134,
        "R" + (i + 1),
        "b" + (r.cls === "cmp" ? " hot" : "")
      ) +
      text(RX[i] + 50, 156, r.v, "mono b");
  });
  g += dots.map(dot).join("");
  if (got) g += text(404, 38, got, "b hot", "start");
  return g + text(340, 244, note, "b");
}

const ALL = [0, 1, 2];

/** 쓰기 v2 를 세 복제본에 보내고, fast 에 든 복제본만 제때 확인한다. */
function write(fast: number[], note: string): string[] {
  const out = tween(6, t =>
    frame(
      [V1, V1, V1],
      ALL.map(i => ({
        p: pt(CL, TOP(i), fast.includes(i) ? t : t * 0.5),
        cls: "act",
        v: "v2",
      }))
    )
  );
  const done = ALL.map(i => (fast.includes(i) ? V2 : OLD));
  const back = tween(6, t =>
    frame(
      done,
      [
        ...fast.map(i => ({ p: pt(TOP(i), CL, t), cls: "bluebox" })),
        ...ALL.filter(i => !fast.includes(i)).map(i => ({
          p: pt(CL, TOP(i), 0.5 + t * 0.12),
          cls: "act",
          v: "v2",
        })),
      ],
      t === 1 ? note : ""
    )
  );
  return [...out, ...back, frame(done, [], note, "쓰기 성공")];
}

/** 읽기를 targets 에 보내 응답 값(v2 / v1)을 받아 온다. */
function read(reps: Rep[], targets: number[], got: string, note: string) {
  const out = tween(5, t =>
    frame(
      reps,
      targets.map(i => ({ p: pt(CL, TOP(i), t), cls: "bluebox" }))
    )
  );
  const back = tween(5, t =>
    frame(
      reps,
      targets.map(i => ({
        p: pt(TOP(i), CL, t),
        cls: reps[i].v === "v2" ? "act" : "off",
        v: reps[i].v,
      }))
    )
  );
  return [...out, ...back, frame(reps, [], note, got)];
}

const X0 = 150;
const U = 150;
/** 로그(ONE)는 첫 확인, 잔액(QUORUM)은 두 번째 확인이 오면 성공한다. */
function race(t: number): string {
  let g = text(16, 24, "확인이 도착하는 순서", "h", "start");
  [1, 2, 3].forEach(k => {
    const x = X0 + k * U;
    g +=
      line(x, 56, x, 190, "wire dash") +
      circle(x, 200, 7, t >= k ? "act" : "off") +
      text(x, 224, "R" + k + " 확인", "sm mut");
  });
  [
    ["로그 · ONE", 1, 70],
    ["잔액 · QUORUM", 2, 120],
  ].forEach(([name, k, y]) => {
    const done = t >= (k as number);
    g +=
      text(16, (y as number) + 17, name as string, "b", "start") +
      rect(
        X0,
        y as number,
        Math.min(t, k as number) * U,
        24,
        done ? "act" : "bluebox",
        4
      );
    if (done)
      g += text(
        X0 + (k as number) * U + 10,
        (y as number) + 17,
        "성공",
        "b hot",
        "start"
      );
  });
  return g + line(X0 + t * U, 52, X0 + t * U, 194, "wire hot");
}

export const viz: NetViz = {
  title:
    "쓰기 수준 + 읽기 수준이 복제 계수보다 크면 최근에 확인된 쓰기를 읽는다",
  label:
    "Cassandra 복제본 3개에서 QUORUM 쓰기와 QUORUM 읽기는 겹치고 ONE 쓰기와 ONE 읽기는 겹치지 않는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const q = quorum(RF);
    const sets: [string[], string][] = [
      [
        write([0, 1], "확인 " + q + "개 = 쿼럼 ⌊" + RF + "/2⌋ + 1"),
        "QUORUM 쓰기: 복제본 " + q + "개가 확인하면 성공입니다.",
      ],
      [
        read(
          [V2, V2, OLD],
          [1, 2],
          "v2 채택",
          "쓰기 2 + 읽기 2 = 4 > RF " + RF
        ),
        "QUORUM 읽기는 응답 v2·v1 중 최신인 v2 를 채택합니다.",
      ],
      [write([0], "확인 1개"), "ONE 쓰기: 복제본 하나만 확인해도 성공입니다."],
      [
        read(
          [V2, OLD, OLD],
          [2],
          "v1 (이전 값)",
          "쓰기 1 + 읽기 1 = 2 ≤ RF " + RF
        ),
        "ONE 읽기가 아직 v1 인 R3 에 닿으면 이전 값을 읽습니다.",
      ],
    ];
    const scenes: Scene[] = sets.map(([steps, caption]) => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 80,
      caption,
    }));
    const steps = Array.from({ length: 11 }, (_, i) => race((i * 3) / 10));
    scenes.push({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 80,
      caption: "로그는 ONE 으로 빨리, 잔액은 QUORUM 으로 한 번 더 기다립니다.",
    });
    return scenes;
  },
};
