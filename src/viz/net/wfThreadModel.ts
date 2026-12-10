import { circle, lerp, rect, text, type NetViz } from "./svg.ts";
import { along, scene, seg, type Pt } from "./wfMotion.ts";

/** 서블릿 스택은 동시 요청 수만큼 스레드가 필요하다. */
export const servletThreads = (requests: number) => requests;

const rowY = (i: number) => 40 + i * 30;

function servlet(p: number, done: number, n: number): string {
  let g =
    text(20, 22, "서블릿 스택: 요청 하나에 스레드 하나", "h", "start") +
    text(640, 22, "DB 응답 대기", "sm mut", "end");
  let dots = "";
  let active = 0;
  for (let i = 0; i < n; i++) {
    const s = (i - done) * 0.12;
    const u = i < done ? 1 : seg(p, s, s + 0.64);
    if (u <= 0) continue;
    const y = rowY(i);
    const on = u >= 0.4;
    if (on) active++;
    g +=
      rect(20, y, 80, 24, "box") +
      text(60, y + 17, "요청 " + (i + 1), "sm b") +
      rect(190, y, 100, 24, on ? "act" : "off") +
      text(240, y + 17, "스레드 " + (i + 1), on ? "sm b inv" : "sm b mut") +
      rect(310, y + 5, 330, 14, "panel", 3);
    if (u > 0.4) g += rect(310, y + 5, 330 * seg(u, 0.4, 1), 14, "bluebox", 3);
    if (!on) dots += circle(lerp(100, 190, u / 0.4), y + 12, 6, "cmp");
  }
  return g + dots + text(340, 272, "스레드 " + servletThreads(active), "b hot");
}

const SLOT = (i: number) => 80 + i * 36;
const WY = [95, 139];
const WORKER = [0, 1, 0];
const NAME = ["A", "B", "C"];

function shell(
  busy: boolean[],
  fills: number[],
  queue: number[],
  resp: number,
  toks: string
): string {
  let g =
    text(20, 22, "리액티브 스택: 소수의 event loop worker", "h", "start") +
    rect(230, 50, 170, 120, "panel") +
    text(315, 68, "event loop worker", "sm mut") +
    rect(480, 50, 170, 150, "soft") +
    text(565, 68, "I/O 진행 중", "sm mut") +
    rect(250, 188, 130, 26, "box") +
    text(315, 206, "응답 " + resp, "sm b");
  WY.forEach((y, j) => {
    g +=
      rect(250, y - 15, 130, 30, busy[j] ? "act" : "cmp") +
      text(
        258,
        y + 4,
        "worker " + (j + 1),
        busy[j] ? "sm b inv" : "sm b hot",
        "start"
      );
  });
  for (let i = 0; i < 3; i++) {
    g +=
      text(492, SLOT(i) + 17, NAME[i], "sm b mut") +
      rect(505, SLOT(i), 130, 24, "panel", 4);
    if (fills[i] > 0.01)
      g += rect(505, SLOT(i), 130 * fills[i], 24, "bluebox", 4);
  }
  queue.forEach(i => {
    g +=
      rect(20, 50 + i * 34, 70, 28, "box") +
      text(55, 69 + i * 34, "요청 " + NAME[i], "sm b");
  });
  return g + toks + text(340, 244, "고정된 worker 2개 (예)", "b hot");
}

const tok = (x: number, y: number, i: number) =>
  circle(x, y, 11, "bluebox") + text(x, y + 4, NAME[i], "sm b inv");

const T_END = [0.5, 0.8, 0.3];

function loopIn(p: number): string {
  const busy = [false, false];
  const fills = [0, 0, 0];
  const queue: number[] = [];
  let toks = "";
  for (let i = 0; i < 3; i++) {
    const s = i * 0.2;
    const u = seg(p, s, s + 0.5);
    if (u === 0) {
      queue.push(i);
      continue;
    }
    const w = WORKER[i];
    const pts: Pt[] = [
      [90, 64 + i * 34],
      [336, WY[w]],
      [380, WY[w]],
      [495, SLOT(i) + 12],
    ];
    const [x, y] = along(pts, u);
    if (u < 1 && x >= 250 && x <= 380 && Math.abs(y - WY[w]) < 16)
      busy[w] = true;
    fills[i] = T_END[i] * seg(p, s + 0.5, 1);
    if (u < 1) toks += tok(x, y, i);
  }
  return shell(busy, fills, queue, 0, toks);
}

const T_FULL = [0.7, 0.2, 0.45];

function loopOut(p: number): string {
  const busy = [false, false];
  const fills = [0, 0, 0];
  let toks = "";
  let resp = 0;
  for (let i = 0; i < 3; i++) {
    const u = seg(p, T_FULL[i], T_FULL[i] + 0.3);
    if (u === 0) {
      fills[i] = T_END[i] + (1 - T_END[i]) * seg(p, 0, T_FULL[i]);
      continue;
    }
    if (u === 1) {
      resp++;
      continue;
    }
    const w = WORKER[i];
    let x: number;
    let y: number;
    if (u < 0.4)
      [x, y] = along(
        [
          [495, SLOT(i) + 12],
          [372, WY[w]],
        ],
        u / 0.4
      );
    else if (u < 0.65) {
      [x, y] = [372, WY[w]];
      busy[w] = true;
    } else
      [x, y] = along(
        [
          [372, WY[w]],
          [392, WY[w]],
          [392, 176],
          [340, 200],
        ],
        (u - 0.65) / 0.35
      );
    toks += tok(x, y, i);
  }
  return shell(busy, fills, [], resp, toks);
}

function compare(p: number): string {
  let g =
    text(170, 22, "서블릿 스택", "h") +
    text(510, 22, "WebFlux", "h") +
    text(340, 44, "동시 요청 7개", "sm mut") +
    rect(360, 160, 300, 40, "soft") +
    text(510, 216, "I/O 대기", "sm mut") +
    rect(420, 54, 70, 26, "act") +
    text(455, 71, "worker 1", "sm b inv") +
    rect(530, 54, 70, 26, "act") +
    text(565, 71, "worker 2", "sm b inv");
  let dots = "";
  let threads = 0;
  for (let i = 0; i < 7; i++) {
    const u = seg(p, i * 0.08, i * 0.08 + 0.4);
    const on = u >= 1;
    if (on) threads++;
    g +=
      rect(20 + i * 44, 150, 36, 36, on ? "act" : "off") +
      text(38 + i * 44, 173, i + 1, on ? "sm b inv" : "sm b mut");
    if (!on) dots += circle(38 + i * 44, lerp(110, 168, u), 9, "bluebox");
    {
      const [dx, dy] = along(
        [
          [378 + i * 44, 100],
          [i % 2 ? 565 : 455, 86],
          [378 + i * 44, 180],
        ],
        u
      );
      dots += circle(dx, dy, 9, "bluebox");
    }
  }
  return (
    g +
    dots +
    text(170, 238, "스레드 " + servletThreads(threads), "b hot") +
    text(510, 238, "스레드 2 (예)", "b hot")
  );
}

export const viz: NetViz = {
  title: "서블릿 스택의 스레드 점유와 리액티브 스택의 event loop",
  label:
    "서블릿 스택에서는 요청마다 스레드 하나가 DB 응답을 기다리며 점유되고, 리액티브 스택에서는 소수의 event loop worker 가 I/O 를 걸어 두고 다른 요청을 처리하는 과정",
  W: 680,
  H: 290,
  scenes() {
    return [
      scene(
        8,
        p => servlet(p, 0, 3),
        "서블릿 스택은 요청 하나를 스레드 하나가 맡아 DB 응답이 올 때까지 붙잡힙니다."
      ),
      scene(
        8,
        p => servlet(p, 3, 7),
        "동시 요청이 늘면 대기를 흡수할 스레드도 같은 비율로 늘어납니다."
      ),
      scene(
        12,
        loopIn,
        "worker 는 I/O 를 걸어 두고 기다리지 않은 채 다음 요청 A, B, C 를 차례로 받습니다."
      ),
      scene(
        12,
        loopOut,
        "I/O 결과가 도착하는 순서(B, C, A)대로 worker 가 이어서 응답합니다."
      ),
      scene(
        10,
        compare,
        "같은 동시 요청 7개를 서블릿은 스레드 7개로, WebFlux 는 고정된 소수의 worker 로 받습니다."
      ),
    ];
  },
};
