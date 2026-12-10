import { circle, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, fly, scene, type Pt } from "./kdcKit.ts";

export const MEMBERS = [
  "equals()",
  "hashCode()",
  "toString()",
  "componentN()",
  "copy()",
];
const SX = 560;
const sy = (i: number) => 44 + 46 * i;

const dots = (a: Pt, b: Pt) =>
  circle(a[0], a[1], 6, "act") + circle(b[0], b[1], 6, "bluebox");

function draw(arrived: number, filled: number, over = "", src = false): string {
  let g =
    rect(70, 20, 210, 215, "panel", 8) +
    text(175, 40, "User", "h") +
    text(82, 64, "주 생성자", "sm mut", "start") +
    line(80, 146, 270, 146, "wire faint") +
    text(82, 162, "본문", "sm mut", "start");
  if (src) g += text(30, 96, "Kim", "b mono") + text(30, 130, "30", "b mono");
  MEMBERS.forEach((_, i) => {
    g += line(280, 110, 485, sy(i), "wire faint");
  });
  g +=
    chip(
      175,
      92,
      150,
      arrived >= 1 ? "name = Kim" : "name",
      arrived >= 1 ? "box" : "soft"
    ) +
    chip(
      175,
      126,
      150,
      arrived >= 2 ? "age = 30" : "age",
      arrived >= 2 ? "box" : "soft"
    ) +
    chip(175, 190, 150, 'memo = ""', "off");
  MEMBERS.forEach((m, i) => {
    g += chip(SX, sy(i), 150, m, i < filled ? "cmp" : "soft", "b mono");
  });
  return g + over;
}

const send = (slot: number): string[] => {
  const a = fly([250, 92], [478, sy(slot) - 6], 3);
  const b = fly([250, 126], [478, sy(slot) + 6], 3);
  const nums = (p: Pt, q: Pt) =>
    slot === 3
      ? text(p[0] - 12, p[1] + 3, "1", "sm mut", "end") +
        text(q[0] - 12, q[1] + 3, "2", "sm mut", "end")
      : "";
  return [
    ...a.map((p, i) => draw(2, slot, dots(p, b[i]) + nums(p, b[i]))),
    draw(2, slot + 1),
  ];
};

const bounce = (slot: number): string[] => {
  const out = fly([250, 190], [374, sy(slot)], 2);
  const back = fly([374, sy(slot)], [250, 190], 2);
  const bar = line(388, sy(slot) - 16, 388, sy(slot) + 16, "wire hot");
  return [
    ...out.map(p => draw(2, 5, circle(p[0], p[1], 6, "act"))),
    ...back.map(p => draw(2, 5, circle(p[0], p[1], 6, "off") + bar)),
  ];
};

export const viz: NetViz = {
  title: "주 생성자 프로퍼티가 다섯 멤버로 흘러 들어갑니다",
  label:
    "User(name, age) 의 주 생성자 프로퍼티 값이 equals, hashCode, toString, componentN, copy 로 흘러 들어가고 본문 프로퍼티 memo 는 어느 멤버에도 닿지 못하는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const arrive = fly([52, 92], [104, 92], 4);
    const arrive2 = fly([52, 126], [104, 126], 4);
    return [
      scene("인자 Kim, 30 이 주 생성자 프로퍼티 name, age 로 들어갑니다.", [
        draw(0, 0, "", true),
        ...arrive.map((p, i) => draw(0, 0, dots(p, arrive2[i]), true)),
        draw(2, 0, "", true),
      ]),
      scene(
        "두 프로퍼티 값이 equals, hashCode, toString 의 재료가 됩니다.",
        [0, 1, 2].flatMap(send)
      ),
      scene(
        "componentN 에는 name 이 1번, age 가 2번으로 들어가고 copy 도 같은 프로퍼티로 생성됩니다.",
        [3, 4].flatMap(send)
      ),
      scene("본문에 선언한 memo 는 어느 멤버에도 닿지 못하고 되돌아옵니다.", [
        ...[0, 1, 2, 3, 4].flatMap(bounce),
        draw(2, 5),
      ]),
    ];
  },
};
