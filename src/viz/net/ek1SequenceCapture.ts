import { lerp, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, frames, play } from "./ek1Kit.ts";

export const ITEMS = [1, 2, 3, 4];
export const isEven = (n: number) => n % 2 === 0;

/** filter 람다는 소비할 때마다 원소마다 한 번 돌고 count++ 를 실행한다. */
export function consume(count: number) {
  return { count: count + ITEMS.length, result: ITEMS.filter(isEven) };
}
export const AFTER_FIRST = consume(0).count;
export const AFTER_SECOND = consume(AFTER_FIRST).count;

const SY = 66;
const LY = 118;
const GX = 340;
const SX = (i: number) => 50 + i * 56;
const TX = (j: number) => 500 + j * 64;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

type Dot = { n: number; x: number; y: number; hot: boolean };
type St = {
  count: number;
  src: number;
  mv: Dot | null;
  out: (Dot & { off: boolean })[];
  pulse: boolean;
};

const num = (d: Dot, off = false) =>
  chip(
    d.x,
    d.y,
    40,
    String(d.n),
    off ? "off" : d.hot ? "cmp" : "box",
    "mono sm b" + (d.hot && !off ? " hot" : "")
  );

function frame(s: St): string {
  let g = text(136, 100, "시퀀스", "mono sm mut");
  ITEMS.forEach((n, i) => {
    g += rect(SX(i) - 22, SY - 17, 44, 34, "panel", 5);
    g += num({
      n,
      x: SX(i),
      y: lerp(14, SY, clamp(s.src * 1.6 - i * 0.25)),
      hot: false,
    });
  });
  g += rect(GX - 40, 56, 80, 100, s.pulse ? "cmp" : "box", 8);
  g +=
    text(GX, 74, "filter", "mono sm b") +
    text(GX, 96, "count++", "mono sm mut");
  g += line(GX, 38, GX, 56, "wire");
  g += rect(GX - 40, 6, 80, 32, s.pulse ? "cmp" : "box", 6);
  g += text(GX, 26, "count " + s.count, "mono sm b" + (s.pulse ? " hot" : ""));
  g +=
    rect(465, 84, 180, 68, "panel", 8) + text(555, 78, "결과", "mono sm mut");
  for (const o of s.out) g += num(o, o.off);
  if (s.mv) g += num(s.mv);
  return g;
}

/** 원소를 하나씩 filter 로 보내며 count 가 오르고 짝수만 결과로 나간다. */
function run(start: number): string[] {
  const steps: string[] = [];
  const out: St["out"] = [];
  let count = start;
  let j = 0;
  let d = 0;
  ITEMS.forEach((n, i) => {
    const base = { src: 1, pulse: false };
    frames(2, t =>
      steps.push(
        frame({
          ...base,
          count,
          out: [...out],
          mv: { n, x: lerp(SX(i), GX, t), y: lerp(SY, LY, t), hot: false },
        })
      )
    );
    count++;
    steps.push(
      frame({
        src: 1,
        pulse: true,
        count,
        out: [...out],
        mv: { n, x: GX, y: LY, hot: true },
      })
    );
    const even = isEven(n);
    const to = even ? [TX(j++), LY] : [300 + 50 * d++, 178];
    frames(2, (t, k) => {
      const dot = {
        n,
        x: lerp(GX, to[0], t),
        y: lerp(LY, to[1], t),
        hot: even,
      };
      if (k === 1) out.push({ ...dot, off: !even });
      steps.push(
        frame({ ...base, count, out: [...out], mv: k === 1 ? null : dot })
      );
    });
  });
  return steps;
}

function bars(t: number): string {
  const v = [0, AFTER_FIRST * clamp(t * 2), AFTER_SECOND * clamp(t * 2 - 1)];
  const lab = ["선언 직후", "toList 1회", "toList 2회"];
  let g = text(340, 40, "count", "mono h") + line(120, 190, 560, 190, "wire");
  v.forEach((h, i) => {
    const cx = 200 + i * 140;
    if (h > 0.01)
      g += rect(
        cx - 30,
        190 - h * 12,
        60,
        h * 12,
        i === 2 ? "act" : "bluebox",
        4
      );
    g += text(cx, 190 - h * 12 - 6, Math.round(h), "mono b");
    g += text(cx, 208, lab[i], "sm mut");
  });
  return g;
}

export const viz: NetViz = {
  title: "시퀀스가 var 를 캡처하면",
  label:
    "지연 평가되는 시퀀스의 filter 람다가 var count 를 캡처해 toList 를 두 번 호출할 때 원소가 하나씩 지나며 count 가 4 에서 8 이 되는 과정",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const idle = { count: 0, mv: null, out: [], pulse: false };
    return [
      play(
        frames(5, t => frame({ ...idle, src: t })),
        "원소가 놓여도 filter 는 돌지 않아 count 는 0 입니다."
      ),
      play(
        run(0),
        "toList() 한 번에 원소 4개가 filter 를 지나며 count 가 " +
          AFTER_FIRST +
          " 가 되고 결과는 [2, 4] 입니다.",
        90
      ),
      play(
        run(AFTER_FIRST),
        "다시 부르면 처음부터 돌아 count 는 " + AFTER_SECOND + " 이 됩니다.",
        90
      ),
      play(
        frames(6, t => bars(t)),
        "count 막대가 0, 4, 8 로 자랍니다."
      ),
    ];
  },
};
