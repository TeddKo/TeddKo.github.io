import { line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, prog, scene } from "./kflowKit.ts";

/** 걸음 단위 일정: 대입이 StateFlow 에 닿는 걸음과 수집자가 값을 받는 걸음. */
export const SETS = [
  { v: 1, at: 18 },
  { v: 2, at: 26 },
  { v: 3, at: 34 },
];
export const DUP_AT = 42;
export const BUSY: [number, number] = [12, 46];
export const GETS = [
  { v: 0, at: 10 },
  { v: 3, at: 52 },
];

const valueAt = (f: number) =>
  SETS.reduce((cur, s) => (f >= s.at ? s.v : cur), 0);

const SL = 230;
const SR = 370;
const CL = 490;
const Y = 130;
const WR = 92;

const head = (s: string) => text(340, 20, s, "h");

function draw(f: number): string {
  const busy = f >= BUSY[0] && f < BUSY[1];
  let g =
    line(WR, Y, SL, Y, "wire faint") +
    line(SR, Y, CL, Y, "wire faint") +
    rect(8, Y - 22, 84, 44, "box", 6) +
    text(50, Y + 4, "value =", "b mono") +
    text(300, 92, "StateFlow", "sm mut") +
    rect(SL, Y - 32, SR - SL, 64, "cmp", 6) +
    chip(300, Y, valueAt(f), "act", 16) +
    text(560, 92, "collector", "sm mut") +
    rect(CL, Y - 32, 140, 64, busy ? "cmp" : "box", 6) +
    rect(504, Y + 12, 112, 10, "panel", 3);
  if (busy)
    g += rect(
      504,
      Y + 12,
      112 * prog(f, BUSY[0], BUSY[1] - BUSY[0]),
      10,
      "bluebox",
      3
    );
  const sub = prog(f, 0, 4);
  if (sub > 0 && sub < 1) {
    const x = lerp(CL, SR, sub);
    g += chip(x, Y, "", "bluebox", 5) + text(x, Y - 12, "구독", "sm b blue");
  }
  const out = (t0: number, v: number) => {
    const p = prog(f, t0, 6);
    return p > 0 && p < 1 ? chip(lerp(SR + 11, CL - 11, p), Y, v) : "";
  };
  g += out(4, 0) + out(46, 3);
  const into = (t0: number, v: number) => {
    const p = prog(f, t0, 6);
    return p > 0 && p < 1
      ? chip(lerp(WR + 11, SL - 11, p), Y, v, "bluebox")
      : "";
  };
  g += into(12, 1) + into(20, 2) + into(28, 3);
  const dup = prog(f, 38, 4);
  if (dup > 0 && dup < 1)
    g += chip(lerp(WR + 11, SL - 11, dup), Y, 3, "bluebox");
  const back = prog(f, DUP_AT, 4);
  if (back > 0 && back < 1)
    g += chip(lerp(SL - 11, WR + 11, back), Y, 3, "off");
  if (f >= 38 && f < 54) g += text(160, Y - 22, "같은 값 무시", "sm mut");
  SETS.slice(1).forEach((n, i) => {
    if (f < n.at) return;
    const x = 270 + i * 60;
    g += chip(x, lerp(Y + 40, Y + 80, prog(f, n.at, 6)), SETS[i].v, "off");
    if (f >= n.at + 4) g += text(x, Y + 110, "덮어씀", "sm mut");
  });
  const got = GETS.filter(x => f >= x.at);
  got.forEach((x, i) => (g += chip(506 + i * 34, 205, x.v)));
  if (got.length) g += text(560, 236, "받은 값", "sm mut");
  return g;
}

const part = (caption: string, a: number, b: number) =>
  scene(caption, b - a, t => head("StateFlow") + draw(a + t), 70);

export const viz: NetViz = {
  title: "StateFlow 는 최신 값 하나를 들고, 바쁜 수집자는 중간 값을 건너뜁니다",
  label:
    "StateFlow 에 1, 2, 3, 3 을 대입하는 동안 delay(100) 에 들어간 collector 가 0 을 받은 뒤 덮인 1, 2 를 건너뛰고 3 을 받아 [0, 3] 이 되며 같은 값 3 의 재대입은 무시되는 애니메이션",
  W: 680,
  H: 246,
  scenes: () => [
    part("수집자가 구독하면 현재 값 0 을 바로 받습니다.", 0, 11),
    part("0 을 받은 수집자는 delay(100) 에 들어가 바빠집니다.", 12, 25),
    part("바쁜 동안 1, 2, 3 이 차례로 대입되어 앞 값은 덮입니다.", 26, 41),
    part("마지막 3 은 현재 값과 같아서 무시됩니다.", 42, 49),
    part("수집자가 돌아왔을 때 읽는 것은 3 이어서 [0, 3] 이 됩니다.", 50, 60),
  ],
};
