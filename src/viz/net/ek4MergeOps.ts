import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, clamp, frames } from "./ek4Util.ts";

export const INPUT = [1, 2, 3, 4];
/** 홀수만 값이 남고 짝수는 null 이 되는 변환. */
export const transform = (x: number): number | null => (x % 2 ? x : null);
export const MAPPED = INPUT.map(transform);
export const RESULT = MAPPED.filter((v): v is number => v !== null);
/** map 뒤 filterNotNull 은 순회 2번에 중간 리스트 1개, mapNotNull 은 순회 1번에 중간 리스트 0개. */
export const costs = () => ({
  two: { passes: 2, temps: 1 },
  one: { passes: 1, temps: 0 },
});

const PW = 325;
const PH = 230;
const PY = 28;
const PX = [10, 345];
const sy = (i: number) => PY + 66 + i * 30;
const resIdx = (i: number) => MAPPED.slice(0, i).filter(v => v !== null).length;
const stagger = (t: number, i: number) => clamp((t - 0.15 * i) / 0.4);

const nullChip = (x: number, y: number) =>
  rect(x - 17, y - 10, 34, 20, "off", 5) + text(x, y + 4, "null", "sm mut");
const val = (x: number, y: number, v: number | null, cls = "box") =>
  v === null ? nullChip(x, y) : chip(x, y, v, cls);
const slots = (x: number, n: number) =>
  Array.from({ length: n }, (_, i) =>
    rect(x - 18, sy(i) - 13, 36, 26, "soft", 5)
  ).join("");
const bar = (x: number, label: string, lit: boolean) =>
  text(x, PY + 36, label, "sm mut") +
  rect(x - 5, sy(0) - 16, 10, sy(3) - sy(0) + 32, lit ? "cmp" : "panel", 3);

type Pass = { two1: number; two2: number; one: number };

function draw(p: Pass, done = false): string {
  const c = costs();
  const txt = (passes: number, temps: number) =>
    "순회 " + passes + " · 중간 리스트 " + temps;
  const counts = [
    txt(
      (p.two1 > 0 ? 1 : 0) + (p.two2 > 0 ? 1 : 0),
      p.two1 >= 1 ? c.two.temps : 0
    ),
    txt(p.one > 0 ? c.one.passes : 0, p.one > 0 ? c.one.temps : 0),
  ];
  const L = PX[0];
  const R = PX[1];
  const lx = { in: 30, op1: 82, mid: 138, op2: 196, res: 284 };
  const rx = { in: 30, op: 156, res: 284 };
  let g =
    rect(L, PY, PW, PH, "panel", 8) +
    text(L + PW / 2, PY + 20, "map → filterNotNull", "h");
  g +=
    rect(R, PY, PW, PH, "panel", 8) +
    text(R + PW / 2, PY + 20, "mapNotNull", "h");
  g +=
    text(L + lx.in, PY + 36, "입력", "sm mut") +
    text(L + lx.mid, PY + 36, "중간", "sm mut") +
    text(L + lx.res, PY + 36, "결과", "sm mut");
  g +=
    text(R + rx.in, PY + 36, "입력", "sm mut") +
    text(R + rx.res, PY + 36, "결과", "sm mut");
  g +=
    bar(L + lx.op1, "map", p.two1 > 0 && p.two1 < 1) +
    bar(L + lx.op2, "filterNotNull", p.two2 > 0 && p.two2 < 1);
  g += bar(R + rx.op, "mapNotNull", p.one > 0 && p.one < 1);
  g +=
    slots(L + lx.in, 4) +
    slots(L + lx.mid, 4) +
    slots(L + lx.res, 4) +
    slots(R + rx.in, 4) +
    slots(R + rx.res, 4);
  INPUT.forEach((v, i) => {
    g += chip(L + lx.in, sy(i), v) + chip(R + rx.in, sy(i), v);
    const u1 = p.two1 >= 1 ? 1 : stagger(p.two1, i);
    const u2 = p.two2 >= 1 ? 1 : stagger(p.two2, i);
    const uo = p.one >= 1 ? 1 : stagger(p.one, i);
    const m = MAPPED[i];
    if (u1 >= 1) g += val(L + lx.mid, sy(i), m);
    else if (u1 > 0) {
      const [x, y] = at(
        [
          [lx.in, sy(i)],
          [lx.mid, sy(i)],
        ],
        u1
      );
      g += val(L + x, y, u1 < 0.5 ? v : m);
    }
    if (u2 > 0 && m !== null) {
      const [x, y] = at(
        [
          [lx.mid, sy(i)],
          [lx.res, sy(resIdx(i))],
        ],
        u2
      );
      g += chip(L + x, y, m, u2 >= 1 ? "bluebox" : "box");
    } else if (u2 > 0 && u2 < 1) {
      const [x] = at(
        [
          [lx.mid, sy(i)],
          [lx.op2, sy(i)],
        ],
        u2 * 2
      );
      if (u2 < 0.8) g += val(L + x, sy(i), null);
    }
    if (uo > 0 && m !== null) {
      const [x, y] = at(
        [
          [rx.in, sy(i)],
          [rx.res, sy(resIdx(i))],
        ],
        uo
      );
      g += chip(R + x, y, uo < 0.5 ? v : m, uo >= 1 ? "bluebox" : "box");
    } else if (uo > 0 && uo < 1) {
      const [x] = at(
        [
          [rx.in, sy(i)],
          [rx.op, sy(i)],
        ],
        uo * 2
      );
      if (uo < 0.8) g += val(R + x, sy(i), uo < 0.5 ? v : null);
    }
  });
  g += text(L + PW / 2, PY + PH - 12, counts[0], "b" + (done ? " hot" : ""));
  g += text(R + PW / 2, PY + PH - 12, counts[1], "b" + (done ? " hot" : ""));
  return g;
}

export const viz: NetViz = {
  title: "map 뒤에 null 을 걸러내는 두 가지 방법",
  label:
    "map 뒤 filterNotNull 은 순회 2번과 중간 리스트를 만들고 mapNotNull 은 순회 1번으로 결과를 만드는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const run = (
      n: number,
      f: (t: number) => string,
      caption: string
    ): Scene => {
      const steps = frames(n, f);
      return { svg: steps[steps.length - 1], steps, stepMs: 130, caption };
    };
    const z = { two1: 0, two2: 0, one: 0 };
    const done = { two1: 1, two2: 1, one: 0 };
    return [
      run(
        16,
        t => draw({ ...z, two1: t }),
        "map 이 4개를 모두 돌려 null 이 섞인 중간 리스트가 생깁니다."
      ),
      run(
        16,
        t => draw({ ...z, two1: 1, two2: t }),
        "filterNotNull 이 중간 리스트를 다시 훑어 null 을 걸러냅니다."
      ),
      run(
        16,
        t => draw({ ...done, one: t }),
        "mapNotNull 은 한 번 훑으며 null 을 바로 버립니다."
      ),
      {
        svg: draw({ two1: 1, two2: 1, one: 1 }, true),
        caption: "두 패널의 순회·중간 리스트 카운터를 비교합니다.",
      },
    ];
  },
};
