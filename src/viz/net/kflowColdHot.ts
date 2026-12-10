import { line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, prog, scene } from "./kflowKit.ts";

const PX = 50;
const PW = 130;
const BH = 46;
const SEND = PX + PW;
const CX = 470;
const REQ = 7;
const GAP = 3;
const FLY = 9;
const VALUES = [1, 2, 3];

export const HOT_RUNS = 1;

const slotX = (i: number) => CX + 24 + i * 42;
const head = (s: string) => text(340, 20, s, "h");

/** collector 가 collect 를 부른 뒤 t 걸음째의 한 행. t 가 null 이면 아직 부르기 전. */
function coldRow(
  y: number,
  who: string,
  run: number,
  t: number | null
): string {
  const lit = t !== null && t >= REQ;
  let g =
    line(SEND, y, CX, y, "wire faint") +
    rect(PX, y - BH / 2, PW, BH, lit ? "cmp" : "panel", 6) +
    text(PX + PW / 2, y + 4, "flow { }", lit ? "b mono hot" : "b mono mut") +
    rect(CX, y - BH / 2, 170, BH, "box", 6) +
    text(CX + 85, y - BH / 2 - 7, who, "sm mut");
  if (lit) g += text(PX + PW / 2, y + BH / 2 + 16, "실행 " + run, "sm b hot");
  if (t === null) return g;
  if (t < REQ) {
    const x = lerp(CX, SEND, prog(t, 0, REQ));
    g += chip(x, y, "", "bluebox", 5) + text(x, y - 12, "collect", "sm blue b");
  }
  VALUES.forEach((v, i) => {
    const t0 = REQ + 1 + GAP * i;
    const p = prog(t, t0, FLY);
    if (p >= 1) g += chip(slotX(i), y, v);
    else if (p > 0)
      g += chip(
        lerp(SEND + 11, slotX(i), p),
        y - 16 * Math.sin(Math.PI * p),
        v
      );
  });
  return g;
}

const COLD_T = REQ + 1 + GAP * 2 + FLY;
const rowA = 92;
const rowB = 178;

/** StateFlow 상자 중심 y 와 두 collector 의 y. */
const HX = 210;
const HW = 130;
const HY = 125;
const COLL_Y = [70, 180];
const W_END = 90;

function hotBase(subs: number, v: number, tag: string): string {
  let g =
    rect(20, HY - 22, 70, 44, "box", 6) +
    text(55, HY + 4, "emit", "b mono") +
    text(HX + HW / 2, HY - 46, "StateFlow", "sm mut") +
    rect(HX, HY - 35, HW, 70, "cmp", 6) +
    chip(HX + HW / 2, HY, v, "act", 16) +
    text(HX + HW / 2, HY + 54, tag, "sm b hot");
  for (let k = 0; k < subs; k++) {
    const y = COLL_Y[k];
    g +=
      line(HX + HW, HY, CX, y, "wire faint") +
      rect(CX, y - 24, 170, 48, "box", 6) +
      text(CX + 85, y - 31, "collector " + "AB"[k], "sm mut");
  }
  return g;
}

const send = (t: number, t0: number, v: number) => {
  const p = prog(t, t0, 8);
  return p > 0 && p < 1 ? chip(lerp(W_END, HX, p), HY, v, "bluebox") : "";
};

const SLOT_X = [HX + 40, HX + 90];

/** SharedFlow 상자: cache 는 replay 캐시에 든 칩 문자열, tag 는 아래 이름표. */
function sharedBase(cache: string, tag: string): string {
  return (
    rect(20, HY - 22, 70, 44, "box", 6) +
    text(55, HY + 4, "emit", "b mono") +
    text(HX + HW / 2, HY - 46, "SharedFlow", "sm mut") +
    rect(HX, HY - 35, HW, 70, "cmp", 6) +
    cache +
    text(HX + HW / 2, HY + 54, tag, "sm b hot")
  );
}

const replay2 = (t: number) => {
  const at = [8, 14, 20];
  const n = at.filter(a => t >= a).length;
  const cache = [1, 2, 3].slice(Math.max(0, n - 2), n);
  let g = "";
  cache.forEach((v, i) => {
    g += chip(SLOT_X[cache.length === 1 ? 1 : i], HY, v, "act", 16);
  });
  const fall = prog(t, 20, 6);
  if (t >= 20)
    g +=
      chip(lerp(SLOT_X[0], 215, fall), lerp(HY, HY + 70, fall), 1, "off") +
      (fall >= 1 ? text(215, HY + 96, "밀려남", "sm mut") : "");
  let out = sharedBase(g, "replay = 2");
  out += send(t, 0, 1) + send(t, 6, 2) + send(t, 12, 3);
  const sub = prog(t, 24, 6);
  out +=
    rect(CX, HY - 24, 170, 48, "box", 6) +
    text(CX + 85, HY - 31, "늦은 구독자", "sm mut");
  if (sub > 0 && sub < 1)
    out +=
      chip(lerp(CX, HX + HW, sub), HY + 38, "", "bluebox", 5) +
      text(lerp(CX, HX + HW, sub), HY + 56, "구독", "sm b blue");
  [2, 3].forEach((v, i) => {
    const p = prog(t, 30 + 3 * i, 8);
    out +=
      p >= 1
        ? chip(slotX(i), HY, v)
        : p > 0
          ? chip(lerp(SLOT_X[i] + 16, slotX(i), p), HY, v)
          : "";
  });
  return head("hot Flow") + out;
};

const replay0 = (t: number) => {
  let g = "";
  [0, 6].forEach((t0, i) => {
    const p = prog(t, t0, 8);
    const d = t - (t0 + 8);
    if (p > 0 && p < 1)
      g += chip(lerp(W_END, HX + HW / 2, p), HY, i + 1, "bluebox");
    else if (d >= 0 && d < 4) g += chip(HX + HW / 2, HY, i + 1, "off");
  });
  if (t >= 12) g += text(HX + HW / 2, HY + 4, "사라짐", "sm b mut");
  return head("hot Flow") + sharedBase(g, "replay = 0 · 구독자 0");
};

export const viz: NetViz = {
  title: "cold Flow 는 collect 마다 실행되고 hot Flow 는 하나를 나눕니다",
  label:
    "cold Flow 는 collector 가 collect 를 부를 때마다 flow 블록이 처음부터 다시 실행되고, hot Flow 인 StateFlow 는 여러 collector 가 흐름 하나를 나눠 받으며 SharedFlow 는 replay 만큼 늦은 구독자에게 값을 다시 주는 과정",
  W: 680,
  H: 236,
  scenes() {
    return [
      scene(
        "첫 collect 를 부르면 flow 블록이 실행되어 값을 보냅니다.",
        COLD_T,
        t => head("cold Flow") + coldRow(rowA, "collector 1", 1, t),
        30
      ),
      scene(
        "두 번째 collect 는 flow 블록을 처음부터 따로 실행합니다.",
        Math.ceil(COLD_T / 2.2),
        t =>
          head("cold Flow") +
          coldRow(rowA, "collector 1", 1, 999) +
          coldRow(rowB, "collector 2", 2, Math.round(t * 2.2)),
        30
      ),
      scene(
        "StateFlow 는 구독자가 없어도 최신 값을 들고 있습니다.",
        19,
        t => {
          const v = t >= 18 ? 2 : t >= 8 ? 1 : 0;
          return (
            head("hot Flow") +
            hotBase(0, v, "구독자 0") +
            send(t, 0, 1) +
            send(t, 10, 2)
          );
        },
        40
      ),
      scene(
        "구독자가 둘이어도 흐름은 하나이고 같은 값을 받습니다.",
        28,
        t => {
          const v = t >= 19 ? 3 : 2;
          let g =
            head("hot Flow") +
            hotBase(2, v, "구독자 2 · 흐름 " + HOT_RUNS) +
            send(t, 11, 3);
          COLL_Y.forEach(y => {
            const a = prog(t, 0, 9);
            const b = prog(t, 19, 9);
            g +=
              a >= 1
                ? chip(slotX(0), y, 2)
                : a > 0
                  ? chip(lerp(HX + HW + 11, slotX(0), a), lerp(HY, y, a), 2)
                  : "";
            g +=
              b >= 1
                ? chip(slotX(1), y, 3)
                : b > 0
                  ? chip(lerp(HX + HW + 11, slotX(1), b), lerp(HY, y, b), 3)
                  : "";
          });
          return g;
        },
        40
      ),
      scene(
        "replay = 2 는 최근 2개를 캐시해 늦게 구독한 쪽이 2 와 3 을 받습니다.",
        42,
        replay2,
        30
      ),
      scene(
        "replay = 0 에 구독자도 없으면 emit 한 값은 중단 없이 곧바로 사라집니다.",
        22,
        replay0,
        30
      ),
    ];
  },
};
