import { lerp, moveAlong, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, frames, play } from "./ek1Kit.ts";

type C = {
  x: number;
  y: number;
  w: number;
  label: string;
  cls: string;
  tc: string;
};
type St = {
  fn: string;
  input: [number, string] | null;
  chips: C[];
  skip: boolean;
  noValue: boolean;
  upper: boolean;
  fail: boolean;
};
const S0: St = {
  fn: "함수",
  input: null,
  chips: [],
  skip: false,
  noValue: false,
  upper: false,
  fail: false,
};

function frame(s: St): string {
  let g =
    rect(20, 95, 130, 70, s.fail ? "act" : "box", 8) +
    text(85, 135, s.fn, s.fail ? "mono b inv" : "mono b");
  if (s.input) g += chip(85, s.input[0], 54, s.input[1], "box", "mono sm b");
  g +=
    rect(300, 70, 170, 130, s.skip ? "off" : "panel", 8) +
    text(385, 90, "호출자", "h");
  for (const [y, name] of [
    [104, "값"],
    [144, "이유"],
  ] as const)
    g +=
      rect(312, y, 146, 30, s.skip ? "off" : "box", 5) +
      text(320, y + 19, name, "sm mut", "start");
  if (s.noValue) g += text(400, 163, "?", "b mut");
  if (s.skip) g += text(385, 222, "catch 없음", "sm mut");
  g +=
    rect(540, 95, 120, 70, s.upper ? "cmp" : "box", 8) +
    text(600, 135, "상위 호출자", s.upper ? "b hot" : "b");
  for (const c of s.chips)
    g +=
      chip(c.x, c.y, c.w, "", "box", "sm") +
      chip(c.x, c.y, c.w, c.label, c.cls, c.tc);
  return g;
}

const ret = (
  label: string,
  w: number,
  cls: string,
  tc: string,
  y0: number,
  y1: number,
  t: number
): C => ({
  x: lerp(190, 400, t),
  y: lerp(y0, y1, t),
  w,
  label,
  cls,
  tc,
});

export const viz: NetViz = {
  title: "결과를 못 만들 때 null, Failure, 예외는 어떻게 다른가",
  label:
    "함수가 결과를 만들 수 없을 때 null 칩은 이유 없이 호출자에게 도착하고, sealed Failure 칩은 이유 칩과 함께 도착하며, 예외 칩은 catch 없는 호출자를 지나 상위 호출자로 올라가는 애니메이션",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const abc: [number, string] = [62, '"abc"'];
    return [
      play(
        [
          ...frames(4, t =>
            frame({ ...S0, input: [lerp(20, 62, t), '"abc"'] })
          ),
          frame({ ...S0, input: abc, fail: true }),
          frame({ ...S0, input: abc }),
          frame({ ...S0, input: abc, fail: true }),
        ],
        "숫자로 바꿀 수 없는 입력이 들어와 함수가 결과를 만들지 못합니다."
      ),
      play(
        frames(6, (t, k) =>
          frame({
            ...S0,
            fn: "~OrNull",
            input: abc,
            noValue: k === 5,
            chips: [ret("null", 44, "act", "sm b inv", 130, 119, t)],
          })
        ),
        "~OrNull 함수는 이유 없이 null 만 돌려줍니다."
      ),
      play(
        frames(6, t =>
          frame({
            ...S0,
            fn: "parseAge",
            input: abc,
            chips: [
              ret("Failure", 60, "cmp", "sm b hot", 125, 119, t),
              ret("숫자가 아닙니다", 104, "cmp", "sm b hot", 150, 159, t),
            ],
          })
        ),
        "이유가 필요하면 sealed 클래스 Failure 에 이유를 담아 돌려줍니다."
      ),
      play(
        frames(5, t =>
          frame({
            ...S0,
            fn: "parseAge",
            input: [62, '"30"'],
            chips: [ret("Success(30)", 94, "cmp", "sm b hot", 125, 119, t)],
          })
        ),
        "정상이면 같은 Outcome 타입의 Success 에 값을 담습니다."
      ),
      play(
        moveAlong(
          [
            [85, 165],
            [85, 187],
            [600, 187],
            [600, 150],
          ],
          9,
          (x, y) =>
            frame({
              ...S0,
              fn: "함수",
              skip: true,
              upper: x > 540 && y < 170,
              chips: [
                { x, y, w: 44, label: "예외", cls: "act", tc: "sm b inv" },
              ],
            })
        ),
        "예외는 catch 없는 호출자를 지나 위로 올라가며 호출자가 처리를 빠뜨릴 수 있습니다."
      ),
    ];
  },
};
