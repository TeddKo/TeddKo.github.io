import { circle, rect, text, type NetViz } from "./svg.ts";
import { along, chip, ph, scene, type Pt } from "./vfcKit.ts";

const sc = (n: number, draw: (k: number) => string, caption: string) =>
  scene(n, draw, caption, 66);

const PX = [10, 345];
const PW = 325;
const ROW = [112, 167, 222];
const RATE = 0.08;

type Panel = {
  dot: ({ u: number; res: boolean } | null)[];
  bar: number[];
  fail: number;
  one: boolean;
  wait?: number;
};

const num = (x: number, y: number, n: number, res: boolean) =>
  circle(x, y, 9, res ? "box" : "bluebox") +
  text(x, y + 4, n, res ? "sm b" : "sm b inv");

function panel(px: number, label: string, p: Panel): string {
  let g = rect(px, 28, PW, 240, "panel", 8) + text(px + PW / 2, 50, label, "h");
  const x = px + 140;
  if (p.one) g += rect(x, 66, 170, 178) + text(x + 85, 82, "인스턴스", "b");
  ROW.forEach((y, i) => {
    if (!p.one) {
      const live = p.bar[i] > 0;
      g += rect(x, y - 22, 170, 44, live ? "box" : "off");
      if (live)
        g += text(x + 10, y - 8, "인스턴스 " + (i + 1), "sm mut", "start");
    } else g += text(x + 10, y - 8, "호출 " + (i + 1), "sm mut", "start");
    if (!p.one && p.bar[i] <= 0) return;
    g += rect(x + 10, y, 150, 12, "panel", 3);
    if (p.bar[i] > 0)
      g += rect(
        x + 10,
        y,
        150 * p.bar[i],
        12,
        p.fail === i ? "off" : "bluebox",
        3
      );
    if (p.fail === i)
      g += text(x + 10 + 150 * p.bar[i] + 8, y + 11, "×", "b hot", "start");
    if (p.wait === i) g += chip(x + 118, y - 12, 84, "외부 API 대기");
  });
  p.dot.forEach((d, i) => {
    if (!d) return;
    const pts: Pt[] = d.res
      ? [
          [px + 138, ROW[i]],
          [px + 30, ROW[i]],
        ]
      : [
          [px + 26, ROW[i]],
          [px + 138, ROW[i]],
        ];
    const [dx, dy] = along(pts, d.u);
    g += num(dx, dy, i + 1, d.res);
  });
  return g;
}

const legend = (x = false) =>
  circle(250, 284, 6, "bluebox") +
  text(262, 288, "호출", "sm mut", "start") +
  circle(330, 284, 6, "box") +
  text(342, 288, "응답", "sm mut", "start") +
  (x
    ? text(412, 288, "×", "b hot", "start") +
      text(428, 288, "예외", "sm mut", "start")
    : "");

const both = (a: Panel, b: Panel, x = false) =>
  panel(PX[0], "기존 서버리스", a) +
  panel(PX[1], "Fluid compute", b) +
  legend(x);

const barAt = (k: number, i: number) =>
  Math.min(1, Math.max(0, RATE * (k - 2 * i - 5)));
const arrive = (k: number, i: number) =>
  k <= 2 * i + 5 ? { u: ph(k, 2 * i, 2 * i + 5), res: false } : null;
const leave = (k: number, i: number, t0: number) =>
  k < t0 + 2 * i ? null : { u: ph(k, t0 + 2 * i, t0 + 2 * i + 5), res: true };

const run = (k: number): Panel => ({
  dot: [0, 1, 2].map(i => arrive(k, i)),
  bar: [0, 1, 2].map(i => barAt(k, i)),
  fail: -1,
  one: false,
});
const both2 = (k: number) => both(run(k), { ...run(k), one: true });

const full: Panel = {
  dot: [null, null, null],
  bar: [1, 1, 1],
  fail: -1,
  one: false,
};

/** 대기 장면: 호출 2 가 외부 API 를 기다리는 동안 다른 호출의 막대는 계속 차오른다. */
const STALL = { from: 12, to: 18 };
function waiting(k: number, one: boolean): Panel {
  const bar = [0, 1, 2].map(i => {
    const b = barAt(k, i);
    if (i !== 1) return b;
    if (k < STALL.from) return b;
    return Math.min(1, 0.4 + RATE * Math.max(0, k - STALL.to));
  });
  const done = [0, 1, 2].map(
    i =>
      Math.ceil(1 / RATE) +
      2 * i +
      5 +
      1 +
      (i === 1 ? STALL.to - STALL.from : 0)
  );
  return {
    dot: [0, 1, 2].map(i =>
      k >= done[i] ? leave(k, 0, done[i]) : arrive(k, i)
    ),
    bar,
    fail: -1,
    one,
    wait: k >= STALL.from && k < STALL.to ? 1 : undefined,
  };
}

/** 예외 장면: 호출 2 는 막대가 40% 에서 멈추고 나머지는 끝까지 간다. */
function isolate(k: number): Panel {
  const bar = [0, 1, 2].map(i => {
    const b = barAt(k, i);
    return i === 1 ? Math.min(b, 0.4) : b;
  });
  const done = [0, 1, 2].map(i =>
    i === 1 ? 99 : Math.ceil(1 / RATE) + 2 * i + 5 + 1
  );
  return {
    dot: [0, 1, 2].map(i =>
      k >= done[i] ? leave(k, 0, done[i]) : arrive(k, i)
    ),
    bar,
    fail: bar[1] >= 0.4 ? 1 : -1,
    one: true,
  };
}

const WX = 177 + 140;
const WY = 112;

/** waitUntil 장면: 응답이 나간 뒤에도 같은 인스턴스에서 후처리 막대가 이어진다. */
function afterResponse(k: number): string {
  let g =
    rect(177, 28, PW, 240, "panel", 8) +
    text(177 + PW / 2, 50, "Fluid compute", "h") +
    rect(WX, 66, 170, 178) +
    text(WX + 85, 82, "인스턴스", "b") +
    text(WX + 10, WY - 8, "호출 1", "sm mut", "start") +
    rect(WX + 10, WY, 150, 12, "panel", 3);
  const b1 = ph(k, 5, 15);
  if (b1 > 0) g += rect(WX + 10, WY, 150 * b1, 12, "bluebox", 3);
  if (k >= 15) {
    g +=
      rect(WX + 10, 176, 150, 12, "panel", 3) +
      rect(WX + 10, 176, 150 * ph(k, 15, 29), 12, "bluebox", 3) +
      chip(WX + 50, 162, 76, "waitUntil");
  }
  if (k <= 5)
    g += num(
      ...along(
        [
          [177 + 26, WY],
          [177 + 138, WY],
        ],
        ph(k, 0, 5)
      ),
      1,
      false
    );
  if (k >= 15)
    g += num(
      ...along(
        [
          [177 + 138, WY],
          [177 + 30, WY],
        ],
        ph(k, 15, 20)
      ),
      1,
      true
    );
  return g + legend();
}

export const viz: NetViz = {
  title: "호출 세 개를 인스턴스가 받는 방식",
  label:
    "기존 서버리스는 호출마다 인스턴스가 생기고 Fluid compute 는 한 인스턴스가 여러 호출을 동시에 처리하며 응답 뒤에도 waitUntil 후처리가 이어지는 과정",
  W: 680,
  H: 300,
  scenes() {
    return [
      sc(
        11,
        k => both2(k),
        "호출 세 개가 오면 왼쪽은 인스턴스 세 개가 되고 오른쪽은 인스턴스 하나가 모두 받습니다."
      ),
      sc(
        22,
        k => both(waiting(k + 11, false), waiting(k + 11, true)),
        "호출 2 가 외부 API 를 기다리는 동안에도 오른쪽 인스턴스는 다른 호출의 막대를 계속 채웁니다."
      ),
      sc(
        22,
        k => both(full, isolate(k + 8), true),
        "한 호출이 예외로 멈춰도 같은 인스턴스의 다른 호출은 끝까지 이어집니다."
      ),
      sc(
        30,
        afterResponse,
        "응답이 나간 뒤에도 waitUntil 후처리가 같은 인스턴스에서 이어집니다."
      ),
    ];
  },
};
