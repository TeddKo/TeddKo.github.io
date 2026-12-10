import {
  arrow,
  lerp,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { at, bx, chip, dot, lab, scn, seg } from "./sjvmKit.ts";

const PX = [190, 320, 450];
const PHASE = ["timers", "poll", "check"];
const QN = [1, 3, 2];

function loopTop(on: number): string {
  let g =
    text(340, 18, "이벤트 루프", "h") + bx(20, 30, 120, 36, "box", "JS 스레드");
  g += arrow(142, 48, 188, 48, "wire");
  PHASE.forEach((p, i) => {
    g += bx(PX[i], 30, 100, 36, on === i ? "cmp" : "box", p);
    if (i < 2) g += arrow(PX[i] + 102, 48, PX[i + 1] - 2, 48, "wire");
  });
  return g;
}

const BACKW: [number, number][] = [
  [550, 76],
  [572, 76],
  [572, 176],
  [170, 176],
  [170, 76],
  [200, 76],
];

function phases(t: number): string {
  const lap = t < 0.5;
  const mx = lerp(PX[0] + 10, PX[2] + 100, Math.min(1, t / 0.5));
  const on = lap
    ? PX.findIndex(x => mx >= x && mx <= x + 100)
    : t >= 1
      ? 0
      : -1;
  let g = loopTop(on);
  g +=
    line(552, 48, 572, 48, "wire faint") +
    line(572, 48, 572, 176, "wire faint") +
    line(572, 176, 170, 176, "wire faint") +
    arrow(170, 176, 170, 52, "wire faint");
  PHASE.forEach((_, p) => {
    const left = Math.ceil(QN[p] * (1 - seg(mx, PX[p] + 5, PX[p] + 95)));
    for (let k = 0; k < left; k++)
      g += chip(PX[p] + 2, 88 + k * 28, 96, "cmp", "콜백");
  });
  const [dx, dy] = lap ? [mx, 76] : at(BACKW, (t - 0.5) / 0.5);
  return g + dot(dx, dy, "", "act", 5);
}

const OUT: [number, number][] = [
  [80, 68],
  [80, 200],
  [610, 200],
  [610, 148],
];
const BACK: [number, number][] = [
  [558, 112],
  [372, 112],
];

function kernel(t: number): string {
  const out = seg(t, 0, 0.4);
  const back = seg(t, 0.6, 0.85);
  const idle = t >= 0.4 && t < 0.6;
  const poll = t >= 0.85;
  let g =
    loopTop(poll ? 1 : -1) +
    line(80, 68, 80, 200, "wire faint") +
    line(80, 200, 610, 200, "wire faint") +
    line(610, 200, 610, 148, "wire faint") +
    lab(340, 194, "I/O 요청", "sm mut") +
    bx(560, 86, 100, 62, idle ? "cmp" : "box", "시스템 커널");
  if (poll) g += chip(322, 100, 96, "cmp", "콜백");
  if (t < 0.4) {
    const [x, y] = at(OUT, out);
    g += dot(x, y, "", "act", 6);
  } else if (idle) g += dot(610, 148, "", "act", 6);
  else if (t < 0.85) {
    const [x, y] = at(BACK, back);
    g += dot(x, y, "", "bluebox", 6);
  }
  return g;
}

const thread = (cls: string, sub = "") =>
  rect(380, 70, 130, 80, cls, 6) +
  text(445, 88, "JS 스레드", "b") +
  (sub ? text(445, 146, sub, "sm mut") : "");

function block(t: number): string {
  const a = lerp(290, 580, seg(t, 0, 0.4));
  const h = lerp(210, 392, seg(t, 0.1, 0.5));
  const b = lerp(130, 300, seg(t, 0.2, 0.6));
  const c = lerp(50, 225, seg(t, 0.3, 0.7));
  const stuck = h > 380;
  const wait = Number(seg(t, 0.2, 0.6) >= 1) + Number(seg(t, 0.3, 0.7) >= 1);
  const busy = !stuck && a + 70 > 380 && a < 510;
  let g = thread(stuck ? "off" : busy ? "cmp" : "box", stuck ? "막힘" : "");
  g += chip(a, 112, 70, "cmp", "콜백 A");
  g += chip(b, 112, 70, wait ? "off" : "cmp", "콜백 B");
  g += chip(c, 112, 70, wait > 1 ? "off" : "cmp", "콜백 C");
  g += chip(h, 112, 90, "act", "CPU 콜백");
  if (wait) g += lab(300, 102, "대기 " + wait, "sm b hot");
  return g;
}

function worker(t: number): string {
  const hx = lerp(210, 300, seg(t, 0, 0.3)) + lerp(0, 120, seg(t, 0.3, 0.55));
  const hy = lerp(112, 200, seg(t, 0.3, 0.55));
  const b = lerp(130, 600, seg(t, 0.3, 0.8));
  const c = lerp(50, 520, seg(t, 0.45, 0.95));
  const run = (x: number) => x + 70 > 380 && x < 510;
  let g = thread(run(b) || run(c) ? "cmp" : "box");
  g +=
    rect(380, 170, 130, 58, seg(t, 0.3, 0.55) >= 1 ? "cmp" : "box", 6) +
    text(445, 186, "Worker", "b");
  g += chip(b, 112, 70, "cmp", "콜백 B");
  g += chip(c, 112, 70, "cmp", "콜백 C");
  return g + chip(hx, hy, 90, "act", "CPU 콜백");
}

const TX = [60, 250, 440];
function tokio(t: number): string {
  const p = seg(t, 0.2, 0.8);
  const [sx, sy] = at(
    [
      [66, 144],
      [66, 186],
      [446, 186],
      [446, 88],
    ],
    p
  );
  const stolen = p >= 1;
  let g = text(340, 18, "Tokio 멀티스레드 스케줄러", "h");
  TX.forEach((x, i) => {
    g += bx(
      x,
      30,
      150,
      40,
      i === 2 ? (stolen ? "cmp" : "off") : "cmp",
      "스레드 " + (i + 1),
      i === 2 && !stolen ? "놀고 있음" : ""
    );
  });
  [1, 2, 4]
    .slice(0, p > 0 ? 2 : 3)
    .forEach(
      (n, k) => (g += chip(TX[0] + 6, 88 + k * 28, 138, "cmp", "Future " + n))
    );
  g += chip(TX[1] + 6, 88, 138, "cmp", "Future 3");
  if (p > 0 && !stolen) g += chip(sx, sy, 138, "act", "Future 4");
  if (stolen) g += chip(TX[2] + 6, 88, 138, "act", "Future 4");
  return g;
}

export const viz: NetViz = {
  title: "JS 의 단일 이벤트 루프와, 그것을 여러 스레드로 펼친 Rust Tokio",
  label:
    "JS 이벤트 루프가 단계별 큐를 비우고 CPU 콜백 하나에 막히는 모습, Worker 로 계산을 빼는 모습, Tokio 의 놀고 있는 스레드가 작업을 훔치는 모습",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      scn(
        "점이 timers, poll, check 를 지나며 칸마다 콜백을 비우고 timers 로 돌아갑니다.",
        14,
        phases
      ),
      scn(
        "가능한 I/O 는 커널에 맡기고, 끝난 콜백이 poll 큐로 돌아옵니다.",
        14,
        kernel
      ),
      scn("CPU 를 오래 쓰는 콜백 하나에 뒤의 콜백이 전부 멈춥니다.", 14, block),
      scn("무거운 계산을 Worker 로 빼면 루프가 다시 흐릅니다.", 14, worker),
      scn("놀고 있는 스레드가 바쁜 스레드의 작업을 훔쳐 옵니다.", 12, tokio),
    ];
  },
};
