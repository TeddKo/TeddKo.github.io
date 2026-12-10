import { line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, chips, scene, seg, type Lay, type Pt } from "./jvtKit.ts";

const ROWS = [70, 108, 146];
const T4Y = 184;
const WAIT_X = 45;
const SEAT_X = 170;
const Q = (i: number): Pt => [500 - i * 36, 84];
const IO = (i: number): Pt => [404 + i * 46, 176];
const CAR: Pt[] = [
  [560, 84],
  [560, 140],
];
const OUT: Pt[] = [
  [600, 48],
  [600, 176],
];
const SPAWN: Pt = [372, 84];

function left(enter: number[], t4: number, label: string): string {
  let g =
    rect(10, 8, 320, 234, "panel", 8) +
    text(170, 28, "플랫폼 스레드", "h") +
    text(170, 228, label, "sm mut");
  ROWS.forEach((y, k) => {
    if (enter[k] >= 0.7)
      g +=
        line(187, y, 235, y, "wire ink") +
        rect(235, y - 13, 60, 26, "act", 6) +
        text(265, y + 4, "OS " + (k + 1), "sm b inv");
  });
  ROWS.forEach((y, k) => {
    if (enter[k] > 0)
      g += chip(
        lerp(WAIT_X, SEAT_X, enter[k]),
        y,
        "T" + (k + 1),
        enter[k] >= 1 ? "run" : "wait"
      );
  });
  if (t4 >= 0) {
    const bounce = Math.sin(Math.PI * t4);
    if (bounce > 0.5)
      g +=
        rect(235, T4Y - 13, 60, 26, "off", 6) +
        text(265, T4Y + 4, "생성 실패", "sm b");
    g += chip(
      lerp(WAIT_X, 160, bounce),
      T4Y,
      "T4",
      bounce > 0.5 ? "io" : "wait"
    );
  }
  return g;
}

function right(a: Lay, b: Lay, p: number, label: string): string {
  let g =
    rect(350, 8, 320, 234, "panel", 8) +
    text(510, 28, "가상 스레드", "h") +
    rect(366, 70, 156, 28, "panel", 6) +
    text(444, 114, "실행 대기열", "sm mut") +
    rect(366, 162, 156, 28, "panel", 6) +
    text(444, 206, "I/O 대기", "sm mut") +
    text(510, 232, label, "sm mut");
  CAR.forEach((c, k) => {
    g += text(c[0], c[1] - 22, "carrier-" + (k + 1), "sm mut");
    g += rect(525, c[1] - 15, 70, 30, "box", 6);
    g += line(595, c[1], 618, c[1], "wire ink");
    g +=
      rect(618, c[1] - 13, 46, 26, "act", 6) +
      text(641, c[1] + 4, "OS " + (k + 1), "sm b inv");
  });
  return g + chips(a, b, p, SPAWN);
}

const lay = (
  car: (string | null)[],
  q: string[],
  io: string[] = [],
  out: string[] = []
): Lay => {
  const m: Lay = {};
  car.forEach((id, k) => id && (m[id] = { at: CAR[k], st: "run" }));
  q.forEach((id, i) => (m[id] = { at: Q(i), st: "wait" }));
  io.forEach((id, i) => (m[id] = { at: IO(i), st: "io", bar: 0.3 }));
  out.forEach((id, k) => (m[id] = { at: OUT[k], st: "end" }));
  return m;
};

const L3 = lay(["V1", "V2"], ["V3", "V4", "V5", "V6"]);
const L4: Lay = {
  ...lay([null, null], ["V5", "V6"], ["V1", "V2"]),
  V3: { at: CAR[0], st: "run", d: 0.6 },
  V4: { at: CAR[1], st: "run", d: 0.65 },
};
const L5: Lay = {
  ...lay([null, null], ["V1", "V2"], [], ["V3", "V4"]),
  V5: { at: CAR[0], st: "run", d: 0.6 },
  V6: { at: CAR[1], st: "run", d: 0.65 },
};
export const STATES = [L3, L4, L5];

export const viz: NetViz = {
  title: "플랫폼 스레드와 가상 스레드가 OS 스레드를 쓰는 방식",
  label:
    "플랫폼 스레드는 만들 때마다 OS 스레드가 하나씩 생기고 가상 스레드 여섯 개는 블로킹될 때 carrier 를 비워 주며 OS 스레드 두 개를 나눠 쓰는 모습",
  W: 680,
  H: 250,
  scenes() {
    const full = [1, 1, 1];
    const idle = "가상 스레드 0 : OS 스레드 2";
    const six = "가상 스레드 6 : OS 스레드 2 (N : M)";
    const lab = (n: number) => "스레드 " + n + " : OS 스레드 " + n + " (1 : 1)";
    return [
      scene(
        p =>
          left(
            [seg(p, 0, 0.5), seg(p, 0.25, 0.75), seg(p, 0.5, 1)],
            -1,
            lab(p > 0.9 ? 3 : p > 0.6 ? 2 : 1)
          ) + right({}, {}, 1, idle),
        "스레드를 만들 때마다 OS 스레드가 하나씩 생깁니다."
      ),
      scene(
        p =>
          left(full, p, "스레드 4 시도 · OS 스레드 3 (예시 한도)") +
          right({}, {}, 1, idle),
        "OS 스레드 한도(예시 3개)를 넘으면 네 번째 스레드는 생성에 실패합니다."
      ),
      scene(
        p => left(full, 1, lab(3)) + right({}, L3, p, six),
        "가상 스레드 여섯 개 중 둘만 carrier 에 mount 되고 나머지는 대기합니다."
      ),
      scene(
        p => left(full, 1, lab(3)) + right(L3, L4, p, six),
        "V1 과 V2 가 블로킹되면 carrier 를 비우고 대기하던 V3 와 V4 가 mount 됩니다."
      ),
      scene(
        p => left(full, 1, lab(3)) + right(L4, L5, p, six),
        "V3 와 V4 가 끝나면 V5 와 V6 가 mount 되고 I/O 가 끝난 V1 과 V2 는 대기열로 돌아갑니다."
      ),
    ];
  },
};
