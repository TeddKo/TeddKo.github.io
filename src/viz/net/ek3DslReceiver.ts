import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, dot, head, scene, seg, type Pt } from "./ek3Scene.ts";

/** Int.(Int) -> Int 로 정의한 addTo: this 는 리시버, it 는 인자. */
export const addTo = (self: number, it: number) => self + it;

const HOME: Pt = [75, 126];
const FN: Pt = [220, 126];
const REST: Pt = [405, 222];
const SLOT = [100, 138];

const receiver = (t: number) => {
  const a = seg(t, 0, 0.4);
  const m = seg(t, 0.4, 0.6);
  const out = seg(t, 0.6, 1);
  let g =
    head("3.addTo(4)") +
    text(60, 82, "리시버", "sm mut") +
    text(60, 176, "인자", "sm mut") +
    rect(250, 90, 180, 72, m > 0 && out < 1 ? "cmp" : "box", 8) +
    text(262, 112, "this", "sm mut", "start") +
    text(262, 146, "it", "sm mut", "start") +
    text(390, 108, "this + it", "b mono") +
    arrow(430, 126, 530, 126, "wire faint");
  if (m < 1) {
    g += chip(
      ...at(
        [
          [60, 100],
          [320, 112],
          [390, 134],
        ],
        lerp(0, 0.78, a) + 0.22 * m
      ),
      30,
      28,
      "3",
      "act",
      "b inv"
    );
    g += chip(
      ...at(
        [
          [60, 150],
          [320, 146],
          [390, 134],
        ],
        lerp(0, 0.78, a) + 0.22 * m
      ),
      30,
      28,
      "4",
      "bluebox",
      "b inv"
    );
  }
  if (out > 0)
    g += chip(
      ...at(
        [
          [390, 134],
          [430, 126],
          [560, 126],
        ],
        out
      ),
      34,
      28,
      String(addTo(3, 4)),
      "box",
      "b hot"
    );
  return g;
};

const LAM = (p: Pt) => chip(p[0], p[1], 64, 28, "람다", "cmp", "sm b hot");

type St = {
  head: string;
  lam: Pt | null;
  menu: boolean;
  arrow: number;
  items: { p: Pt; label: string }[];
  lunch: boolean;
  ret: Pt | null;
};

function draw(st: St): string {
  let g =
    head(st.head) +
    rect(43, 112, 64, 28, "soft", 6) +
    text(220, 100, "menu()", "b") +
    rect(180, 108, 80, 36, "box", 6) +
    text(620, 100, "lunch", "b") +
    rect(580, 108, 80, 36, st.lunch ? "cmp" : "box", 6);
  if (st.lunch) g += text(620, 131, "Menu", "b hot");
  if (st.menu) {
    g += rect(320, 40, 170, 130, "box", 8) + text(405, 62, "Menu", "h");
    SLOT.forEach(y => (g += rect(335, y - 14, 140, 28, "panel", 6)));
  }
  if (st.arrow > 0.2) {
    g += arrow(405, 204, 405, lerp(204, 174, st.arrow), "wire hot");
    if (st.arrow >= 1) g += text(455, 196, "this", "sm b hot", "start");
  }
  st.items.forEach(
    i => (g += chip(i.p[0], i.p[1], 70, 22, i.label, "act", "sm b inv"))
  );
  if (st.lam) g += LAM(st.lam);
  if (st.ret) g += dot(st.ret);
  return g;
}

const none: St = {
  head: "",
  lam: null,
  menu: false,
  arrow: 0,
  items: [],
  lunch: false,
  ret: null,
};

const pass = (t: number) =>
  draw({
    ...none,
    head: "menu { … }",
    lam: at([HOME, FN], seg(t, 0, 0.6)),
    menu: t >= 0.7,
  });

const bind = (t: number) =>
  draw({
    ...none,
    head: "apply(init)",
    menu: true,
    lam: at([FN, [220, 222], REST], seg(t, 0, 0.6)),
    arrow: seg(t, 0.6, 1),
  });

const fill = (t: number) => {
  const p = [seg(t, 0, 0.5), seg(t, 0.5, 1)];
  const items = ["김밥", "라면"].map((label, i) => ({
    label,
    p: at([REST, [405, SLOT[i]]], p[i]),
  }));
  return draw({
    ...none,
    head: "item(…) 호출",
    menu: true,
    lam: REST,
    arrow: 1,
    items: items.filter((_, i) => p[i] > 0),
  });
};

const give = (t: number) => {
  const u = seg(t, 0, 0.8);
  return (
    draw({
      ...none,
      head: "lunch 에 대입",
      menu: true,
      items: ["김밥", "라면"].map((label, i) => ({
        label,
        p: [405, SLOT[i]] as Pt,
      })),
      lunch: u >= 1,
      ret:
        u < 1
          ? at(
              [
                [490, 126],
                [580, 126],
              ],
              u
            )
          : null,
    }) + arrow(490, 126, 580, 126, "wire faint")
  );
};

export const viz: NetViz = {
  title: "리시버가 있는 람다로 객체를 채우는 DSL",
  label:
    "리시버가 있는 함수 타입과 menu DSL 이 Menu 객체에 항목을 채워 lunch 에 돌려주는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      scene(
        "리시버가 있는 함수 타입은 3 을 this, 4 를 it 으로 받아 7 을 돌려줍니다.",
        8,
        receiver
      ),
      scene("menu 가 람다를 init 으로 받고 Menu 객체를 만듭니다.", 8, pass),
      scene("람다가 Menu 위에서 실행되며 this 가 Menu 를 가리킵니다.", 8, bind),
      scene(
        "람다 안의 item 호출이 this 인 Menu 의 items 에 쌓입니다.",
        10,
        fill
      ),
      scene("채워진 Menu 가 menu 함수의 결과로 lunch 에 담깁니다.", 8, give),
    ];
  },
};
