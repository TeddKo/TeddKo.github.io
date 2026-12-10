import { lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { clamp01, chip, sceneOf } from "./kdpUtil.ts";

export const GROUPS = [
  {
    name: "생성",
    items: [
      "Abstract Factory",
      "Builder",
      "Factory Method",
      "Prototype",
      "Singleton",
    ],
  },
  {
    name: "구조",
    items: [
      "Adapter",
      "Bridge",
      "Composite",
      "Decorator",
      "Facade",
      "Flyweight",
      "Proxy",
    ],
  },
  {
    name: "행위",
    items: [
      "Chain of Responsibility",
      "Command",
      "Interpreter",
      "Iterator",
      "Mediator",
      "Memento",
      "Observer",
      "State",
      "Strategy",
      "Template Method",
      "Visitor",
    ],
  },
];
export const FEATURED = ["Builder", "Factory Method", "Adapter", "Decorator"];

const BX = [8, 234, 460];
const BW = 212;
const BY = 26;
const CHIP_W = 196;
const slot = (g: number, i: number): [number, number] => [
  BX[g] + BW / 2,
  64 + i * 18,
];
const launch = (g: number): [number, number] => [BX[g] + BW / 2, 280];
const T = 4;

const bins = (counts: number[]) =>
  GROUPS.map(
    (g, i) =>
      rect(BX[i], BY, BW, 238, "panel", 8) +
      text(BX[i] + BW / 2, BY + 20, g.name + " " + counts[i], "h")
  ).join("");

const small = (x: number, y: number, label: string, cls: string) =>
  chip(x, y, CHIP_W, label, cls, cls.includes("act") ? "sm inv" : "sm", 16);

const style = (name: string, hi: number) =>
  hi > 0 && FEATURED.includes(name) ? (hi % 2 ? "act" : "cmp") : "box";

function frame(g: number, f: number, stagger: number): string {
  const counts = GROUPS.map((x, i) => (i < g ? x.items.length : 0));
  const landed: string[] = [];
  const flying: string[] = [];
  GROUPS[g].items.forEach((name, i) => {
    const p = clamp01((f + 1 - i * stagger) / T);
    if (p <= 0) return;
    if (p >= 1) counts[g]++;
    const [x, y] = slot(g, i);
    const pos: [number, number] =
      p >= 1 ? [x, y] : [lerp(launch(g)[0], x, p), lerp(launch(g)[1], y, p)];
    (p >= 1 ? landed : flying).push(
      small(pos[0], pos[1], name, p >= 1 ? "box" : "act")
    );
  });
  GROUPS.forEach((x, gi) => {
    if (gi < g)
      x.items.forEach((name, i) => {
        const [cx, cy] = slot(gi, i);
        landed.push(small(cx, cy, name, "box"));
      });
  });
  return bins(counts) + landed.join("") + flying.join("");
}

function done(hi: number): string {
  let g = bins(GROUPS.map(x => x.items.length));
  GROUPS.forEach((x, gi) =>
    x.items.forEach((name, i) => {
      const [cx, cy] = slot(gi, i);
      g += small(cx, cy, name, style(name, hi));
    })
  );
  return (
    g +
    rect(250, 270, 24, 14, "cmp", 3) +
    text(282, 281, "이 글에서 자세히 다룸", "sm mut", "start")
  );
}

export const viz: NetViz = {
  title: "GoF 패턴 23개가 세 갈래로 나뉘는 모습",
  label: "GoF 책의 23개 패턴이 생성 5개, 구조 7개, 행위 11개로 나뉘는 과정",
  W: 680,
  H: 292,
  scenes(): Scene[] {
    const run = (g: number, stagger: number) => {
      const n = (GROUPS[g].items.length - 1) * stagger + T;
      return Array.from({ length: n }, (_, f) => frame(g, f, stagger));
    };
    const mark = Array.from({ length: 4 }, (_, k) => done(k + 1));
    return [
      sceneOf(run(0, 2), "5개가 생성 갈래로 들어갑니다."),
      sceneOf(run(1, 2), "7개가 구조 갈래로 들어갑니다."),
      sceneOf(run(2, 2), "11개가 행위 갈래로 들어갑니다."),
      sceneOf(
        mark,
        "5 + 7 + 11 = 23개 가운데 이 글은 네 가지를 자세히 봅니다."
      ),
    ];
  },
};
