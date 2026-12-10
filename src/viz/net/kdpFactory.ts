import { arrow, circle, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, chip, sceneOf, type Pt } from "./kdpUtil.ts";

/** Factory Method 호출 순서: render() -> createButton() -> 서브클래스 override. */
export const CALLS = [
  "Screen.render",
  "Screen.createButton",
  "MaterialScreen.createButton",
];

const RX = 70;
const RW = 190;
const rowY = { render: 68, create: 106, over: 196 };

type St = { hl: string; out: boolean };

const row = (y: number, label: string, on: boolean, abstract = false) =>
  rect(RX, y - 14, RW, 28, on ? "cmp" : abstract ? "soft" : "panel", 6) +
  text(RX + 10, y + 4, label, "sm mono b", "start");

function method(s: St): string {
  return (
    rect(40, 34, 260, 100, "panel", 8) +
    text(170, 28, "Screen", "h") +
    row(rowY.render, "render()", s.hl === "render") +
    row(rowY.create, "createButton()", s.hl === "create", true) +
    text(290, 56, "추상", "sm mut", "end") +
    rect(40, 154, 260, 70, "panel", 8) +
    text(170, 148, "MaterialScreen", "h") +
    row(rowY.over, "createButton()", s.hl === "over") +
    arrow(100, 154, 100, 134, "wire dash") +
    text(92, 148, "상속", "sm mut", "end") +
    text(290, 168, "override", "sm mut", "end") +
    rect(440, 46, 220, 44, s.out ? "cmp" : "soft", 8) +
    text(550, 40, "render() 결과", "sm b") +
    (s.out ? text(550, 73, "material button", "sm b") : "")
  );
}

const dot = (p: Pt) => circle(p[0], p[1], 7, "act");
const ramp = (n: number) => Array.from({ length: n }, (_, k) => (k + 1) / n);

/** Abstract Factory: 한 팩토리의 button() 과 checkbox() 가 차례로 같은 제품군 칸에 들어간다. */
function abstractFactory(pb: number, pc: number, done: boolean): string {
  const fly = (p: number, y: number, label: string) =>
    p > 0 && p < 1
      ? chip(
          ...along(
            [
              [250, y],
              [520, y],
            ],
            p
          ),
          170,
          label,
          "act",
          "sm b inv"
        )
      : "";
  const landed = (p: number, y: number, label: string) =>
    p >= 1 ? chip(520, y, 170, label, "bluebox", "sm b inv") : "";
  return (
    rect(40, 34, 240, 150, "panel", 8) +
    text(160, 28, "MaterialFactory", "h") +
    text(270, 56, "WidgetFactory", "sm mut", "end") +
    row(100, "button()", pb > 0 && pb < 1) +
    row(156, "checkbox()", pc > 0 && pc < 1) +
    rect(380, 66, 280, 124, done ? "cmp" : "soft", 8) +
    text(520, 60, "같은 제품군", done ? "sm hot b" : "sm mut b") +
    landed(pb, 100, "material button") +
    landed(pc, 156, "material checkbox") +
    fly(pb, 100, "material button") +
    fly(pc, 156, "material checkbox")
  );
}

const CHAIN = [
  "create(KClass, CreationExtras)",
  "create(Class, CreationExtras)",
  "create(Class)",
];
const CHAIN_Y = [70, 120, 170];
const BOOM_X = 390;

/** 기본 구현끼리 이어 부르다 create(Class) 에서 예외로 끝난다. */
function chain(p: Pt | null): string {
  const hit = p ? CHAIN_Y.filter(y => p[1] >= y - 5).length - 1 : -1;
  const boom = !p || p[0] >= BOOM_X - 10;
  return (
    text(185, 24, "ViewModelProvider.Factory 의 기본 구현", "h") +
    rect(40, 34, 290, 170, "panel", 8) +
    CHAIN.map(
      (label, i) =>
        rect(60, CHAIN_Y[i] - 14, 250, 28, hit === i ? "cmp" : "panel", 6) +
        text(70, CHAIN_Y[i] + 4, label, "sm mono b", "start")
    ).join("") +
    rect(BOOM_X, CHAIN_Y[2] - 18, 270, 36, boom ? "act" : "soft", 8) +
    text(
      BOOM_X + 135,
      CHAIN_Y[2] + 4,
      "UnsupportedOperationException",
      boom ? "sm mono b inv" : "sm mono b mut"
    ) +
    (p ? dot(p) : "")
  );
}

export const viz: NetViz = {
  title: "Factory Method 와 Abstract Factory 가 객체를 만드는 길",
  label:
    "render() 호출이 서브클래스의 createButton 으로 내려가 Button 을 만드는 과정, 한 팩토리가 제품군을 만드는 Abstract Factory, ViewModelProvider.Factory 기본 구현이 create(Class) 까지 이어져 예외로 끝나는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const p1: Pt[] = [
      [14, 52],
      [230, 52],
      [230, rowY.create],
    ];
    const p2: Pt[] = [
      [230, rowY.create],
      [230, rowY.over],
    ];
    const p3: Pt[] = [
      [230, rowY.over],
      [230, rowY.render],
    ];
    const p4: Pt[] = [
      [230, rowY.render],
      [550, rowY.render],
    ];
    const p5: Pt[] = [
      [14, 45],
      [294, 45],
      [294, CHAIN_Y[0]],
      [294, CHAIN_Y[1]],
      [294, CHAIN_Y[2]],
      [BOOM_X, CHAIN_Y[2]],
    ];
    const s1 = ramp(7).map(t =>
      t === 1
        ? method({ hl: "create", out: false }) + dot(p1[2])
        : method({ hl: t > 0.45 ? "render" : "", out: false }) +
          dot(along(p1, t))
    );
    const s2 = ramp(5).map(t =>
      t === 1
        ? method({ hl: "over", out: false }) + dot(p2[1])
        : method({ hl: "create", out: false }) + dot(along(p2, t))
    );
    const s3 = [
      ...ramp(4).map(t =>
        t === 1
          ? method({ hl: "render", out: false })
          : method({ hl: "over", out: false }) +
            chip(...along(p3, t), 56, "Button", "bluebox", "sm b inv")
      ),
      ...ramp(4).map(t =>
        t === 1
          ? method({ hl: "", out: true })
          : method({ hl: "render", out: false }) +
            chip(...along(p4, t), 110, "material button", "act", "sm b inv")
      ),
    ];
    const s4 = [
      ...ramp(4).map(t => abstractFactory(t, 0, false)),
      ...ramp(4).map(t => abstractFactory(1, t, t === 1)),
    ];
    const s5 = [...ramp(10).map(t => chain(along(p5, t))), chain(null)];
    return [
      sceneOf(
        s1,
        "Screen.render() 가 호출되면 추상 메서드 createButton() 으로 이어집니다."
      ),
      sceneOf(
        s2,
        "호출은 서브클래스 MaterialScreen 이 재정의한 createButton() 으로 내려갑니다."
      ),
      sceneOf(
        s3,
        "만들어진 Button 이 render() 로 돌아가고, render() 가 결과 문자열을 돌려줍니다."
      ),
      sceneOf(
        s4,
        "한 팩토리가 button 과 checkbox 를 차례로 만들어 같은 제품군에 담습니다."
      ),
      sceneOf(
        s5,
        "기본 구현이 create(Class) 까지 이어져 UnsupportedOperationException 으로 끝납니다."
      ),
    ];
  },
};
