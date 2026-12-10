import { arrow, line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, prog, scene } from "./kflowKit.ts";

export const INPUT = [1, 2, 3, 4, 5, 6];
export const RESULT = INPUT.filter(v => v % 2 === 0).map(v => v * 10);

const SX = 70;
const FX = 250;
const MX = 400;
const KX = 560;
const LY = 118;
const RY = 196;
const START = 9;
const EVEN_LEN = 19;

const BOXES: [number, string, number, string][] = [
  [SX, "flowOf(1..6)", 112, ""],
  [FX, "filter", 80, "짝수"],
  [MX, "map", 80, "× 10"],
  [KX, "toList", 96, ""],
];

const slot = (i: number) => KX - 40 + i * 40;
const dropSlot = (i: number) => FX - 30 + i * 30;

function base(lit: boolean[], results: number[], dropped: number[]): string {
  let g = arrow(24, LY, 640, LY, "wire faint");
  BOXES.forEach(([x, name, w, tag], i) => {
    g +=
      line(x, 64, x, LY - 14, "wire faint") +
      rect(x - w / 2, 34, w, 30, lit[i] ? "cmp" : "panel", 6) +
      text(x, 54, name, lit[i] ? "b mono hot" : "b mono mut") +
      text(x, 82, tag, "sm mut");
  });
  results.forEach((v, i) => (g += chip(slot(i), RY, v)));
  dropped.forEach((v, i) => (g += chip(dropSlot(i), RY, v, "off")));
  if (results.length) g += text(KX, RY + 30, "받은 값", "sm mut");
  if (dropped.length) g += text(FX, RY + 30, "걸러짐", "sm mut");
  return g;
}

const trigger = (t: number) => {
  const x = lerp(KX, SX, prog(t, 0, 12));
  return (
    text(340, 18, "toList() 호출", "h") +
    base(
      BOXES.map(([bx]) => x <= bx + 0.5),
      [],
      []
    ) +
    chip(x, LY, "", "bluebox", 6) +
    text(x, LY - 16, "toList", "sm b blue")
  );
};

/** 홀수 a 는 filter 에서 떨어지고, 이어서 짝수 a+1 이 끝까지 통과한다. */
function pair(a: number, done: number) {
  const before = INPUT.filter(v => v % 2 === 1 && v < a);
  return (t: number) => {
    const lit = [true, true, true, true];
    const res = RESULT.slice(0, done + (t >= START + EVEN_LEN ? 1 : 0));
    const dr = t >= START ? [...before, a] : before;
    let g = text(340, 18, a + ", " + (a + 1), "h") + base(lit, res, dr);
    if (t < START) {
      const land = dropSlot(before.length);
      g +=
        t < 6
          ? chip(lerp(SX, FX, prog(t, 0, 6)), LY, a, "box")
          : chip(
              lerp(FX, land, prog(t, 6, 3)),
              lerp(LY, RY, prog(t, 6, 3)),
              a,
              "off"
            );
    }
    const b = a + 1;
    const u = t - START;
    if (u >= 0 && u < EVEN_LEN) {
      if (u < 7) g += chip(lerp(SX, FX, prog(u, 0, 6)), LY, b, "box");
      else if (u < 12) g += chip(lerp(FX, MX, prog(u, 7, 5)), LY, b, "box");
      else if (u < 17) g += chip(lerp(MX, KX, prog(u, 12, 5)), LY, b * 10);
      else
        g += chip(
          lerp(KX, slot(done), prog(u, 17, 2)),
          lerp(LY, RY, prog(u, 17, 2)),
          b * 10
        );
    }
    return g;
  };
}

export const viz: NetViz = {
  title: "Flow 연산자는 종단 연산자가 불러야 값을 하나씩 통과시킵니다",
  label:
    "flowOf 1부터 6 을 filter 로 짝수만 통과시키고 map 으로 10 배 한 뒤 toList 결과에 20, 40, 60 이 쌓이는 과정을 종단 연산자 호출부터 값 하나씩 보여 주는 애니메이션",
  W: 680,
  H: 250,
  scenes() {
    return [
      scene(
        "종단 연산자를 부르면 신호가 상류로 올라가 flowOf 가 돌기 시작합니다.",
        14,
        trigger
      ),
      scene(
        "1 은 filter 에서 걸러지고 2 는 map 을 지나 20 이 되어 도착합니다.",
        START + EVEN_LEN + 1,
        pair(1, 0)
      ),
      scene(
        "3 도 걸러지고 4 가 40 이 되어 20 뒤에 쌓입니다.",
        START + EVEN_LEN + 1,
        pair(3, 1)
      ),
      scene(
        "5 는 걸러지고 6 이 60 이 되어 20, 40, 60 이 모입니다.",
        START + EVEN_LEN + 1,
        pair(5, 2)
      ),
    ];
  },
};
