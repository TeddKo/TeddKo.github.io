import { rect, text, type NetViz } from "./svg.ts";
import { chips, scene, type Lay, type Pt, type Place } from "./jvtKit.ts";

export const POOL = 2;
export const TASKS = 6;
export const SLEEP_SEC = 1;

const L = 10;
const R = 350;
const ROW = [80, 140];
const THR = (k: number): Pt => [L + 240, ROW[k]];
const QP = (i: number): Pt => [L + 150 - i * 36, 110];
const OUTP = (k: number): Pt => [L + 305, ROW[k]];
const CARS = (k: number): Pt => [R + 240, ROW[k]];
const SL = (i: number): Pt => [
  R + 48 + (i % 3) * 52,
  190 + Math.floor(i / 3) * 32,
];
const PSPAWN: Pt = [L + 22, 110];
const VSPAWN: Pt = [R + 30, 110];

const ids = (pre: string, n: number) =>
  Array.from({ length: n }, (_, i) => pre + (i + 1));

const sleep = (at: Pt, bar: Place["bar"], via?: Pt, d?: number): Place => ({
  at,
  st: "io",
  tag: "",
  bar,
  d,
  via: via && { at, st: "run" },
});
const queue = (from: number, to: number): Lay => {
  const m: Lay = {};
  ids("t", 6)
    .slice(from, to)
    .forEach((id, i) => (m[id] = { at: QP(i), st: "wait" }));
  return m;
};
const ended = (id: string, k: number): Lay => ({
  [id]: { at: OUTP(k), st: "end" },
});

const P1: Lay = {
  t1: sleep(THR(0), p => 1 - 0.3 * p, THR(0)),
  t2: sleep(THR(1), p => 1 - 0.3 * p, THR(1)),
  ...queue(2, 6),
};
const P2: Lay = {
  t1: sleep(THR(0), p => 1 - (0.3 + 0.7 * p)),
  t2: sleep(THR(1), p => 1 - (0.3 + 0.7 * p)),
  ...queue(2, 6),
};
const P3: Lay = {
  ...ended("t1", 0),
  ...ended("t2", 1),
  t3: sleep(THR(0), 1, THR(0), 0.5),
  t4: sleep(THR(1), 1, THR(1), 0.55),
  ...queue(4, 6),
};
const P4: Lay = {
  t3: sleep(THR(0), p => 1 - p),
  t4: sleep(THR(1), p => 1 - p),
  ...queue(4, 6),
};
const P5: Lay = {
  ...ended("t3", 0),
  ...ended("t4", 1),
  t5: sleep(THR(0), 1, THR(0), 0.5),
  t6: sleep(THR(1), 1, THR(1), 0.55),
};
const P6: Lay = {
  t5: { ...sleep(THR(0), p => 1 - p), endAt: 1 },
  t6: { ...sleep(THR(1), p => 1 - p), endAt: 1 },
};

const vs = (fn: (i: number) => Place): Lay => {
  const m: Lay = {};
  ids("V", 6).forEach((id, i) => (m[id] = fn(i)));
  return m;
};
const V1: Lay = vs(i => sleep(SL(i), p => 1 - 0.3 * p, CARS(i % 2)));
const V2: Lay = vs(i => sleep(SL(i), p => 1 - (0.3 + 0.7 * p)));
const V3: Lay = vs(i => ({
  at: SL(i),
  st: "end",
  tag: "",
  via: { at: CARS(i % 2), st: "run" },
  d: 0.1 * i,
}));
const V3S: Lay = vs(i => ({ at: SL(i), st: "end" }));
export const STATES = { pool: P6, virtual: V3S };

const sec = (t: number) =>
  "경과 " + (Math.round(t * 10) / 10).toFixed(1) + "초";

function frame(
  pa: Lay,
  pb: Lay,
  va: Lay,
  vb: Lay,
  p: number,
  t: number,
  pd: number,
  vd: number,
  idle = false
): string {
  let g =
    rect(L, 8, 320, 262, "panel", 8) +
    text(L + 160, 28, "고정 풀 · 스레드 " + POOL + "개", "h") +
    rect(L + 14, 96, 158, 28, "panel", 6) +
    text(L + 93, 142, "작업 큐", "sm mut") +
    text(L + 160, 262, "완료 " + pd, "sm mut") +
    rect(R, 8, 320, 262, "panel", 8) +
    text(R + 160, 28, "가상 스레드 · 태스크당 1개", "h") +
    rect(R + 14, 168, 158, 72, "panel", 6) +
    text(R + 93, 162, "sleep 중", "sm mut") +
    text(R + 160, 262, "완료 " + vd, "sm mut") +
    text(340, 288, sec(t), "sm b hot");
  ROW.forEach((y, k) => {
    g +=
      text(L + 240, y - 26, "P" + (k + 1), "sm mut") +
      rect(L + 200, y - 20, 80, 40, "box", 8);
    g +=
      text(R + 240, y - 26, "carrier-" + (k + 1), "sm mut") +
      rect(R + 200, y - 20, 80, 40, "box", 8);
    if (idle) g += text(R + 240, y + 4, "비어 있음", "sm mut");
  });
  return g + chips(pa, pb, p, PSPAWN) + chips(va, vb, p, VSPAWN);
}

export const viz: NetViz = {
  title: "sleep 1초짜리 태스크 6개 (예시): 고정 풀과 가상 스레드",
  label:
    "1초 sleep 태스크 여섯 개를 스레드 두 개짜리 풀과 태스크당 가상 스레드로 실행할 때 풀은 sleep 동안 스레드를 붙잡고 가상 스레드는 carrier 를 비워 걸리는 시간이 3초와 1초로 갈리는 모습",
  W: 680,
  H: 292,
  scenes() {
    const S = (
      pa: Lay,
      pb: Lay,
      va: Lay,
      vb: Lay,
      t: (p: number) => number,
      pd: (p: number) => number,
      vd: (p: number) => number,
      cap: string,
      idle = false
    ) =>
      scene(p => frame(pa, pb, va, vb, p, t(p), pd(p), vd(p), idle), cap, 100);
    const z = () => 0;
    return [
      S(
        {},
        P1,
        {},
        V1,
        p => 0.3 * p,
        z,
        z,
        "고정 풀은 스레드 두 개만 sleep 하고 가상 스레드는 sleep 하면서 carrier 를 비웁니다."
      ),
      S(
        P1,
        P2,
        V1,
        V2,
        p => 0.3 + 0.7 * p,
        z,
        z,
        "sleep 하는 동안 가상 스레드 쪽 carrier 두 개는 비어 있습니다.",
        true
      ),
      S(
        P2,
        P3,
        V2,
        V3,
        () => 1,
        p => (p >= 0.9 ? 2 : 0),
        p =>
          ids("V", 6).filter((_, i) => p >= Math.min(1, 0.1 * i + 0.55)).length,
        "1초가 되면 가상 스레드는 모두 끝나고 풀은 t3 와 t4 를 시작합니다."
      ),
      S(
        P3,
        P4,
        V3S,
        V3S,
        p => 1 + p,
        () => 2,
        () => 6,
        "풀의 t3 와 t4 가 sleep 하는 동안 나머지는 큐에서 기다립니다."
      ),
      S(
        P4,
        P5,
        V3S,
        V3S,
        () => 2,
        p => 2 + (p >= 0.9 ? 2 : 0),
        () => 6,
        "2초에 t3 와 t4 가 끝나고 t5 와 t6 이 시작합니다."
      ),
      S(
        P5,
        P6,
        V3S,
        V3S,
        p => 2 + p,
        p => (p >= 1 ? 6 : 4),
        () => 6,
        "여섯 개를 마치기까지 풀은 3초, 가상 스레드는 1초입니다."
      ),
    ];
  },
};
