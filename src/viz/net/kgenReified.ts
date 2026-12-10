import {
  H,
  W,
  chip,
  head,
  lane,
  node,
  scene,
  tick,
  cross,
  clamp,
} from "./kgenKit.ts";
import { lerp, line, rect, text } from "./svg.ts";
import type { NetViz } from "./svg.ts";

export const ITEMS: (number | string)[] = [1, "a", 2];
export const PASS = ITEMS.map(x => typeof x === "number");

const lab = (x: number | string) =>
  typeof x === "number" ? String(x) : '"' + x + '"';

const copy = (f: number) => {
  const ys = [45, 145];
  const names = ["isInstance<String>", "filterIsT<Int>"];
  const types = ["T = String", "T = Int"];
  const p = clamp(f / 0.5);
  const q = clamp((f - 0.5) / 0.5);
  let g =
    node(20, 90, 170, 70, "inline · reified") + chip(105, 135, "본문", "cat");
  ys.forEach((y, i) => {
    g += line(190, 125, 470, y + 30, "wire faint");
    g += node(470, y, 190, 60, names[i], p >= 1 ? "cmp" : "panel");
    g += chip(lerp(105, 500, p), lerp(135, y + 42, p), "본문", "cat");
    if (p >= 1) g += chip(lerp(570, 610, q), y + 42, types[i], "dog");
  });
  return g;
};

const filter = (f: number) => {
  const x = [
    lerp(60, 480, clamp((f - 0.35) / 0.5)),
    lerp(115, 320, clamp((f - 0.1) / 0.35)),
    lerp(170, 570, clamp(f / 0.5)),
  ];
  const drop = clamp((f - 0.45) / 0.2);
  let g =
    node(20, 70, 230, 120, "입력") +
    node(420, 70, 240, 120, "결과") +
    line(330, 70, 330, 190, "wire dash") +
    text(330, 62, "T = Int", "sm mut");
  ITEMS.forEach((it, i) => {
    const y = PASS[i] ? 135 : lerp(135, 205, drop);
    g += chip(x[i], y, lab(it), PASS[i] ? "num" : drop > 0 ? "ghost" : "plain");
  });
  if (drop > 0) g += cross(330, 172);
  if (f >= 1) g += tick(540, 172);
  return g;
};

const size = (f: number) => {
  const ys = [45, 108, 171];
  let g = node(20, 90, 170, 70, "reified 함수") + chip(105, 135, "본문", "cat");
  let done = 0;
  const fly: string[] = [];
  ys.forEach((y, i) => {
    const s = clamp(f * 3 - i);
    if (s >= 1) done++;
    g += line(190, 125, 290, y + 22, "wire faint");
    g += rect(290, y, 130, 44, s >= 1 ? "cmp" : "panel", 8);
    g += text(408, y + 27, "호출 " + (i + 1), "sm b", "end");
    if (s > 0)
      fly.push(chip(lerp(105, 330, s), lerp(135, y + 22, s), "본문", "cat"));
  });
  const h = 130 * (done / 3);
  g +=
    node(520, 45, 140, 170, "코드 크기") +
    rect(560, 75, 60, 130, "panel", 3) +
    (h > 0 ? rect(560, 205 - h, 60, h, "bluebox", 3) : "");
  return g + fly.join("");
};

export const viz: NetViz = {
  title: "inline 과 reified 가 타입을 살리는 방식",
  label:
    "inline 함수 본문이 호출 지점마다 복사되며 reified T 에 구체 타입이 채워져 타입 검사가 가능해지고 코드가 늘어나는 과정",
  W,
  H,
  scenes: () => [
    scene(
      "reified 가 아닌 T 칩은 소거되어 is T 검사에서 튕깁니다.",
      9,
      f =>
        head("T 는 소거됨") +
        lane(f, 125, {
          src: "일반 제네릭 함수",
          dst: "T",
          sub: "소거되어 알 수 없음",
          chip: "is T",
          kind: "plain",
          ok: false,
        })
    ),
    scene(
      "본문 칩이 두 호출로 복사되고 T 자리에 String 과 Int 가 채워집니다.",
      14,
      f => head("호출 지점 복사") + copy(f)
    ),
    scene(
      'T 가 Int 이면 listOf(1, "a", 2) 에서 "a" 칩이 걸러지고 [1, 2] 가 남습니다.',
      12,
      f => head("filterIsT<Int>") + filter(f)
    ),
    scene(
      "호출 칩마다 본문이 복사되어 코드 크기 막대가 찹니다.",
      12,
      f => head("코드 크기") + size(f)
    ),
  ],
};
