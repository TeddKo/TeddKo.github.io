import { arrow, lerp, line, rect, type NetViz, type Scene } from "./svg.ts";
import { at, bx, chip, dot, lab, scn, seg } from "./sjvmKit.ts";

function jit(t: number): string {
  const fill = lerp(0.15, 0.9, seg(t, 0.5, 1));
  const on = t >= 0.45;
  let g =
    bx(170, 40, 130, 44, "cmp", "인터프리터") +
    bx(170, 130, 130, 44, on ? "cmp" : "off", "JIT", "기계어") +
    lab(30, 70, "바이트코드", "sm mut", "start") +
    arrow(100, 48, 168, 48, "wire") +
    arrow(302, 48, 480, 48, "wire") +
    arrow(100, 134, 168, 134, "wire faint") +
    arrow(302, 134, 480, 134, "wire faint") +
    lab(235, 196, "자주 도는 코드만", "sm mut");
  g += lab(570, 40, "처리량", "h");
  g +=
    rect(500, 56, 140, 18, "panel", 4) +
    rect(500, 56, 140 * fill, 18, "bluebox", 4);
  for (let k = 0; k < 3; k++) {
    const slow = seg(t, k * 0.14, k * 0.14 + 0.3);
    if (slow > 0 && slow < 1) g += dot(lerp(108, 490, slow), 48, "", "box", 6);
    const fast = seg(t, 0.55 + k * 0.1, 0.55 + k * 0.1 + 0.2);
    if (fast > 0 && fast < 1) g += dot(lerp(108, 490, fast), 134, "", "act", 5);
  }
  return g;
}

function trad(t: number): string {
  const a = seg(t, 0.1, 0.5);
  const b = seg(t, 0.2, 0.6);
  let g =
    lab(30, 44, "요청", "h", "start") +
    lab(420, 44, "플랫폼 스레드", "h", "start") +
    bx(
      410,
      56,
      130,
      44,
      a >= 1 ? "cmp" : "box",
      "스레드 1",
      a >= 1 ? "블로킹 대기" : ""
    ) +
    bx(
      410,
      126,
      130,
      44,
      b >= 1 ? "cmp" : "box",
      "스레드 2",
      b >= 1 ? "블로킹 대기" : ""
    );
  const ys = [62, 96, 130, 164];
  const to = [67, 137];
  for (let k = 0; k < 4; k++) {
    const p = k < 2 ? (k === 0 ? a : b) : 0;
    const x = lerp(30, 300, p);
    const y = k < 2 ? lerp(ys[k], to[k], p) : ys[k];
    g += chip(x, y, 80, k >= 2 && t > 0.6 ? "off" : "cmp", "요청 " + (k + 1));
  }
  if (t > 0.6) g += lab(70, 202, "대기", "sm b hot");
  return g;
}

const CAR: [number, number][] = [
  [420, 58],
  [420, 118],
];
const POOL: [number, number][] = [
  [180, 190],
  [250, 190],
];

function virtual(t: number): string {
  const q = (i: number): [number, number] => [
    30 + (i % 3) * 56,
    60 + Math.floor(i / 3) * 34,
  ];
  const move = (i: number, p: [number, number]): [number, number] => {
    const k: Record<number, [number, number, number, number]> = {
      0: [0, 0.25, 0.5, 0.7],
      1: [0.1, 0.35, 0.55, 0.75],
    };
    const [a, b, c, d] = k[i];
    const s = q(i);
    const x1 = lerp(s[0], CAR[i][0], seg(t, a, b));
    const y1 = lerp(s[1], CAR[i][1], seg(t, a, b));
    return [
      lerp(x1, POOL[i][0], seg(t, c, d)),
      lerp(y1, POOL[i][1], seg(t, c, d)),
    ];
  };
  const m2 = (i: number): [number, number] => {
    const [a, b] = i === 2 ? [0.65, 0.9] : [0.7, 0.95];
    const s = q(i);
    return [
      lerp(s[0], CAR[i - 2][0], seg(t, a, b)),
      lerp(s[1], CAR[i - 2][1], seg(t, a, b)),
    ];
  };
  let g =
    lab(30, 44, "가상 스레드", "h", "start") +
    lab(420, 44, "OS 스레드", "h", "start") +
    rect(410, 52, 130, 34, "panel", 6) +
    rect(410, 112, 130, 34, "panel", 6) +
    lab(548, 74, "스레드 1", "sm mut", "start") +
    lab(548, 134, "스레드 2", "sm mut", "start") +
    lab(180, 178, "I/O 대기", "sm mut", "start");
  const items: [string, [number, number], string][] = [];
  for (let i = 0; i < 2; i++) {
    const p = move(i, [0, 0]);
    const blocked = t >= 0.45;
    const mounted =
      (t >= 0.25 && t < 0.5 && i === 0) || (t >= 0.35 && t < 0.55 && i === 1);
    items.push(["V" + (i + 1), p, blocked ? "off" : mounted ? "act" : "cmp"]);
  }
  for (let i = 2; i < 4; i++) {
    const p = m2(i);
    items.push(["V" + (i + 1), p, t >= 0.9 ? "act" : "cmp"]);
  }
  for (let i = 4; i < 6; i++) items.push(["V" + (i + 1), q(i), "cmp"]);
  for (const [l, [x, y], c] of items) g += chip(x, y, 44, c, l);
  return g;
}

function goroutine(t: number): string {
  let g =
    lab(30, 44, "연결", "h", "start") +
    bx(230, 56, 150, 130, "panel", "") +
    lab(305, 76, "런타임 스케줄러", "h") +
    lab(440, 44, "OS 스레드", "h", "start") +
    rect(440, 62, 110, 52, "box", 6) +
    lab(495, 78, "스레드 1", "b") +
    rect(440, 130, 110, 52, "box", 6) +
    lab(495, 146, "스레드 2", "b") +
    lab(570, 126, "M:N", "b hot", "start");
  const slot = (k: number): [number, number] => [
    254 + (k % 2) * 58,
    94 + Math.floor(k / 2) * 34,
  ];
  for (let k = 0; k < 4; k++) {
    g += chip(30, 62 + k * 34, 70, "box", "연결 " + (k + 1));
    const s = seg(t, k * 0.13, k * 0.13 + 0.25);
    const d = k === 1 ? seg(t, 0.65, 0.85) : k === 0 ? seg(t, 0.8, 0.97) : 0;
    const [sx, sy] = slot(k);
    const x = lerp(lerp(104, sx, s), 448, d);
    const y = lerp(lerp(62 + k * 34, sy, s), k === 1 ? 88 : 156, d);
    if (s > 0) g += chip(x, y, 44, d >= 1 ? "act" : "cmp", "G" + (k + 1));
  }
  return g;
}

function limit(t: number): string {
  const lim = t >= 0.35 ? 4 : 2;
  const gmp = t >= 0.7 ? 4 : 2;
  const [px, py] = at(
    [
      [270, 90],
      [270, 128],
    ],
    seg(t, 0.35, 0.7)
  );
  let g =
    lab(20, 70, "CPU limit", "b", "start") +
    lab(20, 150, "GOMAXPROCS", "b", "start");
  for (let i = 0; i < 4; i++) {
    g += rect(150 + i * 60, 52, 50, 30, i < lim ? "bluebox" : "panel", 6);
    g += rect(150 + i * 60, 132, 50, 30, i < gmp ? "cmp" : "panel", 6);
  }
  g += lab(420, 73, lim, "h", "start") + lab(420, 153, gmp, "h", "start");
  g += line(270, 86, 270, 128, "wire faint dash");
  if (t >= 0.35 && t < 0.7) g += dot(px, py, "", "act", 6);
  return g + lab(340, 200, "주기적 갱신", "sm mut");
}

export const viz: NetViz = {
  title: "JIT 워밍업, 요청당 스레드, 가상 스레드, 고루틴, GOMAXPROCS",
  label:
    "JVM 의 JIT 워밍업과 처리량 상승, 요청마다 스레드를 붙이던 방식에서 가상 스레드로 넘어가는 모습, Go 의 고루틴 M:N 스케줄링과 GOMAXPROCS 가 CPU limit 을 따르는 모습",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      scn("자주 도는 코드만 JIT 로 넘어가면 처리량이 오릅니다.", 14, jit),
      scn(
        "전통적으로 요청 하나가 플랫폼 스레드 하나를 쓰고 셋째부터 기다립니다.",
        14,
        trad
      ),
      scn(
        "가상 스레드는 대기하면 OS 스레드를 내주고 다른 것이 올라탑니다.",
        16,
        virtual
      ),
      scn(
        "연결마다 고루틴이 생기고 런타임이 스레드에 나눠 얹습니다.",
        14,
        goroutine
      ),
      scn(
        "예를 들어 limit 을 2 에서 4 로 바꾸면 GOMAXPROCS 도 따라갑니다.",
        14,
        limit
      ),
    ];
  },
};
