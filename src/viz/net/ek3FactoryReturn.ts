import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, dot, head, scene, seg, type Pt } from "./ek3Scene.ts";

/** Money 의 두 팩토리: 같은 Long 인자를 달러는 100 배, 센트는 그대로 담는다. */
export const MONEY = {
  of: (dollars: number) => dollars * 100,
  fromCents: (cents: number) => cents,
};

const CY = 113;
const caller = (label = "호출", cls = "box") =>
  chip(48, CY, 64, 36, label, cls);
const fn = (label: string, cls = "box") =>
  rect(170, 95, 120, 36, cls, 6) + text(230, 118, label, "b");
const heap = () =>
  rect(380, 30, 284, 200, "panel", 8) +
  text(394, 48, "객체", "sm mut", "start");
const obj = (i: number, label: string, cls = "box") =>
  chip(500, 90 + i * 80, 120, 40, label, cls);
/** 팩토리 상자 안(이름표 위)에서는 점을 감춘다. */
const fdot = (p: Pt, cls = "act") =>
  p[0] > 175 && p[0] < 285 ? "" : dot(p, cls);
const base = (h: string) =>
  head(h) +
  caller() +
  arrow(80, CY, 170, CY, "wire") +
  line(290, CY, 380, CY, "wire faint") +
  heap();

const ctor = (t: number) => {
  const k = t < 0.5 ? 0 : 1;
  const u = seg(t, k * 0.5, k * 0.5 + 0.5);
  let g = base("생성자") + fn("생성자");
  for (let i = 0; i < 2; i++)
    if (i < k || (i === k && u >= 1)) g += obj(i, "객체 " + "AB"[i]);
  if (u < 1)
    g += fdot(
      at(
        [
          [80, CY],
          [230, CY],
          [440, 90 + k * 80],
        ],
        u
      )
    );
  return g;
};

const cache = (t: number) => {
  const k = t < 0.5 ? 0 : 1;
  const u = seg(t, k * 0.5, k * 0.5 + 0.5);
  const made = k === 1 || u >= 1;
  const hit = k === 1 && u > 0.25 && u < 0.6;
  let g =
    base("캐시를 둔 팩토리") +
    fn("팩토리 함수") +
    rect(170, 142, 120, 28, hit ? "cmp" : "panel", 6) +
    text(230, 160, made ? "캐시: 객체 A" : "캐시: 비어 있음", "sm mut");
  if (made) g += obj(0, "객체 A", k === 1 && u >= 1 ? "cmp" : "box");
  if (k === 1 && u >= 1) g += text(500, 128, "두 호출이 같은 객체", "sm b hot");
  if (u < 1)
    g += fdot(
      at(
        [
          [80, CY],
          [230, CY],
          [440, 90],
        ],
        u
      ),
      k ? "bluebox" : "act"
    );
  return g;
};

const hidden = (t: number) => {
  const out = seg(t, 0, 0.55);
  const back = seg(t, 0.55, 1);
  let g =
    head("인터페이스 뒤의 구현") +
    arrow(80, CY, 170, CY, "wire") +
    line(290, CY, 380, CY, "wire faint") +
    heap() +
    fn("팩토리 함수") +
    chip(500, CY, 120, 40, "TreeImpl", "box") +
    (back >= 1
      ? caller() +
        chip(48, 160, 64, 32, "Tree", "cmp", "b hot") +
        text(500, 154, "호출자에게 안 보임", "sm mut")
      : caller());
  if (out < 1)
    g += dot(
      at(
        [
          [80, CY],
          [230, CY],
          [440, CY],
        ],
        out
      )
    );
  else if (back > 0 && back < 1)
    g += dot(
      at(
        [
          [440, 125],
          [400, 155],
          [48, 155],
          [48, 131],
        ],
        back
      ),
      "bluebox"
    );
  return g;
};

const ROWS = [85, 175];
const named = (t: number) => {
  const k = t < 0.5 ? 0 : 1;
  const u = seg(t, k * 0.5, k * 0.5 + 0.5);
  const y = ROWS[k];
  let g = head("이름 있는 팩토리") + heap();
  ROWS.forEach((ry, i) => {
    const name = i ? "fromCents" : "of";
    g +=
      chip(48, ry, 64, 36, "5") +
      arrow(80, ry, 150, ry, "wire") +
      rect(150, ry - 18, 140, 36, "box", 6) +
      text(220, ry + 4, name, "b") +
      text(220, ry + 32, i ? "cents 그대로" : "dollars × 100", "sm mut") +
      line(290, ry, 380, ry, "wire faint");
    if (i < k || (i === k && u >= 1))
      g += chip(
        520,
        ry,
        130,
        40,
        "cents " + (i ? MONEY.fromCents(5) : MONEY.of(5))
      );
  });
  if (u < 1) {
    const p = at(
      [
        [80, y],
        [220, y],
        [435, y],
      ],
      u
    );
    const val = u < 0.39 ? 5 : k ? MONEY.fromCents(5) : MONEY.of(5);
    if (p[0] < 150 || p[0] > 290)
      g += dot(p) + text(p[0], p[1] - 12, val, "sm b hot");
  }
  return g;
};

const sub = (t: number) => {
  const k = t < 0.5 ? 0 : 1;
  const u = seg(t, k * 0.5, k * 0.5 + 0.5);
  const okDone = k === 1 || u >= 1;
  let g =
    head("하위 클래스 생성") +
    chip(60, CY, 100, 36, "하위 클래스") +
    chip(
      400,
      60,
      150,
      36,
      "상위 생성자",
      okDone ? "cmp" : "box",
      okDone ? "b hot" : "b"
    ) +
    chip(400, 166, 150, 36, "팩토리 함수", k === 1 && u >= 0.5 ? "off" : "box");
  if (okDone) g += text(490, 64, "생성 가능", "sm b hot", "start");
  if (k === 1 && u >= 0.5)
    g += text(490, 170, "생성 불가", "sm b hot", "start");
  if (k === 0 && u < 1)
    g += dot(
      at(
        [
          [110, CY],
          [325, 60],
        ],
        u
      )
    );
  if (k === 1 && u < 1)
    g += dot(
      at(
        [
          [110, CY],
          [325, 164],
          [110, CY],
        ],
        u
      ),
      "bluebox"
    );
  return g;
};

export const viz: NetViz = {
  title: "생성자와 팩토리 함수가 돌려주는 객체",
  label:
    "생성자는 호출마다 새 객체를 만들고 팩토리 함수는 캐시, 인터페이스, 이름으로 그 제약을 푸는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      scene(
        "생성자는 호출할 때마다 새 객체를 하나씩 만들어 돌려줍니다.",
        10,
        ctor
      ),
      scene(
        "캐시를 둔 팩토리는 두 번째 호출에도 같은 객체를 돌려줍니다.",
        10,
        cache
      ),
      scene(
        "팩토리는 반환 타입을 골라 TreeImpl 을 Tree 뒤에 숨깁니다.",
        8,
        hidden
      ),
      scene(
        "같은 Long 인자도 이름으로 의미를 가려 달러는 100 배, 센트는 그대로 담습니다.",
        10,
        named
      ),
      scene(
        "하위 클래스는 상위 생성자를 불러야 하므로 팩토리 함수만으로는 만들 수 없습니다.",
        8,
        sub
      ),
    ];
  },
};
