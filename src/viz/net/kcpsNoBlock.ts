import { rect, text, type NetViz } from "./svg.ts";
import { chip, sc, seg } from "./kcpsKit.ts";

export const TASKS = 4;
export const SLEEP_MS = 100;

/** 스레드 하나, 작업 n 개가 각각 100ms 기다릴 때 전체 시간(실행 시간은 무시). */
export const totals = (n: number) => ({
  sleep: n * SLEEP_MS,
  delay: SLEEP_MS,
});

type KF = [number, number, number][];
const kf = (f: KF, T: number): [number, number] => {
  if (T <= f[0][0]) return [f[0][1], f[0][2]];
  for (let i = 1; i < f.length; i++)
    if (T <= f[i][0]) {
      const u = seg(T, f[i - 1][0], f[i][0]);
      return [
        f[i - 1][1] + (f[i][1] - f[i - 1][1]) * u,
        f[i - 1][2] + (f[i][2] - f[i - 1][2]) * u,
      ];
    }
  const l = f[f.length - 1];
  return [l[1], l[2]];
};

const PX = [10, 345];
const PW = 325;
const PY = 28;
const PH = 240;
const QY = PY + 48;
const LY = PY + 90;
const WY = PY + 139;
const DY = PY + 185;
const END = 400;

const chips = (px: number, i: number, sleep: boolean): KF => {
  const qx = px + 36 + i * 44;
  const tx = px + 160;
  const big = 1e6;
  if (sleep) {
    const e = i === 0 ? -10 : SLEEP_MS * i + 4;
    const l = SLEEP_MS * (i + 1);
    return [
      [-big, qx, QY],
      [e, qx, QY],
      [e + 10, tx, LY],
      [l, tx, LY],
      [l + 10, qx, DY],
      [big, qx, DY],
    ];
  }
  const a = -60 + i * 12;
  const r = a + 108;
  return [
    [-big, qx, QY],
    [a - 6, qx, QY],
    [a, tx, LY],
    [a + 2, tx, LY],
    [a + 8, qx, WY],
    [r, qx, WY],
    [r + 4, tx, LY],
    [r + 5, tx, LY],
    [r + 10, qx, DY],
    [big, qx, DY],
  ];
};

const panel = (pi: number, T: number, drop: number) => {
  const px = PX[pi];
  const sleep = pi === 0;
  const pos = Array.from({ length: TASKS }, (_, i) =>
    kf(chips(px, i, sleep), T)
  );
  const busy = pos.some(([, y]) => Math.abs(y - LY) < 1);
  const el = Math.min(Math.max(0, T), sleep ? END : SLEEP_MS);
  let g =
    rect(px, PY, PW, PH, "panel", 8) +
    text(
      px + PW / 2,
      PY + 22,
      sleep ? "Thread.sleep(100)" : "delay(100)",
      "h mono"
    ) +
    rect(px + 20, LY - 20, 285, 40, busy ? "cmp" : "panel", 6) +
    text(px + 298, LY + 4, "스레드 1개", "sm mut", "end") +
    rect(px + 20, WY - 19, 285, 38, "soft", 6) +
    text(px + 298, WY + 4, "대기", "sm mut", "end") +
    rect(px + 20, DY - 16, 285, 32, "panel", 6) +
    text(px + 298, DY + 4, "완료", "sm mut", "end") +
    rect(px + 20, PY + 214, 225, 12, "panel", 3) +
    (el > 0
      ? rect(px + 20, PY + 214, (225 * el) / END, 12, "bluebox", 3)
      : "") +
    text(px + 305, PY + 225, Math.round(el) + " ms", "b", "end");
  pos.forEach(([x, y], i) => {
    const done = y === DY;
    g += chip(
      x,
      y - (1 - drop) * 14,
      "C" + (i + 1),
      done ? "bluebox" : sleep && Math.abs(y - LY) < 1 ? "act" : "box"
    );
  });
  return g;
};

const draw = (T: number, drop = 1) => panel(0, T, drop) + panel(1, T, drop);

export const viz: NetViz = {
  title: "한 스레드에서 100ms 를 기다리는 작업 4개",
  label:
    "Thread.sleep 은 스레드를 붙잡아 작업이 줄줄이 밀리고 delay 는 중단해 스레드를 비워 모두 함께 기다리는 비교",
  W: 680,
  H: 280,
  scenes() {
    const run = (n: number, a: number, b: number, cap: string) =>
      sc(n, t => draw(a + (b - a) * t), cap);
    return [
      sc(
        8,
        t => draw(-80, t),
        "예시로 작업 4개가 각각 100ms 를 기다리는 일을 스레드 하나에서 처리합니다."
      ),
      run(
        10,
        -80,
        20,
        "Thread.sleep 은 스레드를 붙잡고, delay 는 중단해 스레드를 비웁니다."
      ),
      run(
        12,
        20,
        105,
        "delay 쪽은 대기가 겹쳐 모두 끝났는데 sleep 쪽은 C2 가 아직 줄을 섭니다."
      ),
      run(
        14,
        105,
        415,
        "총 시간은 예시 4개에서 sleep 400ms, delay 약 100ms 입니다(실행 시간은 무시)."
      ),
    ];
  },
};
