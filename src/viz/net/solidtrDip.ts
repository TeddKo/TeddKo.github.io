import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Box = [number, number, number, number];
type Pt = [number, number];
type Key = "app" | "impl" | "dom" | "data" | "room";

export const DEPS: [Key, Key][] = [
  ["impl", "dom"],
  ["data", "dom"],
  ["data", "room"],
  ["app", "impl"],
  ["app", "data"],
];

const B: Record<Key, Box> = {
  app: [250, 8, 180, 44],
  impl: [16, 90, 180, 110],
  dom: [250, 90, 180, 110],
  data: [484, 90, 180, 110],
  room: [484, 226, 180, 44],
};
const TITLE: Record<Key, string> = {
  app: "app:reader",
  impl: "feature:document-info:impl",
  dom: "core:domain",
  data: "core:data",
  room: "core:room",
};
const EDGE: Record<string, [number, number, number, number]> = {
  "impl>dom": [198, 155, 248, 155],
  "data>dom": [482, 155, 432, 155],
  "data>room": [574, 202, 574, 224],
  "app>impl": [290, 52, 120, 88],
  "app>data": [390, 52, 560, 88],
};
const SUB: Partial<Record<Key, string>> = {
  app: "ReaderAppModule",
  room: "DocumentDao",
};
const VM: Box = [26, 144, 160, 22];
const UC: Box = [260, 116, 160, 22];
const IF: Box = [260, 166, 160, 22];
const IMPL: Box = [494, 144, 160, 22];

type O = {
  show?: string[];
  cls?: Partial<Record<string, string>>;
  over?: string;
  head?: string;
};

const dot = (p: Pt, cls = "act") => circle(p[0], p[1], 5, cls);
const chip = (b: Box, label: string, cls = "box") =>
  rect(b[0], b[1], b[2], b[3], cls, 5) +
  text(b[0] + b[2] / 2, b[1] + 15, label, "sm");

function draw(o: O = {}): string {
  const c = o.cls ?? {};
  let g = text(16, 28, o.head ?? "", "h", "start");
  for (const k of Object.keys(B) as Key[]) {
    const [x, y, w, h] = B[k];
    g +=
      rect(x, y, w, h, c[k] ?? "box", 8) +
      text(x + w / 2, y + (SUB[k] ? 17 : 16), TITLE[k], "b") +
      (SUB[k] ? text(x + w / 2, y + 35, SUB[k], "sm mut") : "");
  }
  g +=
    chip(VM, "DocumentInfoViewModel", c.vm) +
    chip(UC, "GetDocumentInfoUseCase", c.uc) +
    chip(IF, "ReaderRepository", c.if) +
    chip(IMPL, "ReaderRepositoryImpl", c.impl);
  g += text(16, 262, "의존 방향", "sm mut", "start") + arrow(70, 258, 100, 258);
  g +=
    circle(150, 258, 5, "bluebox") +
    text(160, 262, "호출 흐름", "sm mut", "start") +
    circle(240, 258, 5, "act") +
    text(250, 262, "의존 · 조립 흐름", "sm mut", "start");
  g += o.over ?? "";
  for (const k of o.show ?? []) g += arrow(...EDGE[k], "wire");
  if (o.show?.includes("data>dom")) g += text(457, 147, "구현", "sm mut");
  return g;
}

const path = (k: string): Pt[] => {
  const [a, b, c, d] = EDGE[k];
  return [
    [a, b],
    [c, d],
  ];
};
const go = (paths: Pt[][], n: number): Pt[][] => {
  const a = paths.map(p => moveAlong(p, n, (x, y) => [x, y] as Pt));
  return Array.from({ length: n }, (_, i) => a.map(s => s[i]));
};
const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 90,
  caption,
});

export const viz: NetViz = {
  title: "DIP: 높은 수준과 낮은 수준이 모두 core:domain 을 향합니다",
  label:
    "feature:document-info:impl 과 core:data 의 의존 화살표가 core:domain 으로 모이고, app:reader 가 조립하며, 호출은 Room 까지 흐르는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const two = ["impl>dom", "data>dom"];
    const three = [...two, "data>room"];
    const five = [...three, "app>impl", "app>data"];
    const s1 = [
      ...go(two.map(path), 6).map(ps =>
        draw({ head: "의존 방향", over: ps.map(p => dot(p)).join("") })
      ),
      ...go([path("data>room")], 5).map(ps =>
        draw({ head: "의존 방향", show: two, over: dot(ps[0]) })
      ),
      draw({ head: "의존 방향", show: three }),
    ];

    const route: Pt[] = [
      [106, 200],
      [106, 216],
      [520, 216],
      [520, 202],
    ];
    const half: Pt[] = route.slice(0, 2).concat([[320, 216]]);
    const bypass =
      line(106, 200, 106, 216, "wire dash faint") +
      line(106, 216, 520, 216, "wire dash faint") +
      line(520, 216, 520, 202, "wire dash faint");
    const out = moveAlong(half, 7, (x, y) => [x, y] as Pt);
    const back = moveAlong([...half].reverse(), 5, (x, y) => [x, y] as Pt);
    const s2 = [
      ...[...out, ...back].map(
        p => draw({ head: "플러그인", show: three }) + bypass + dot(p)
      ),
      draw({ head: "플러그인", show: three }) +
        bypass +
        text(320, 211, "×", "b hot") +
        text(320, 238, "core:data 는 넣지 않음", "sm hot"),
    ];

    const s3 = [
      ...go([path("app>impl"), path("app>data")], 7).map(ps =>
        draw({ head: "조립", show: three, over: ps.map(p => dot(p)).join("") })
      ),
      draw({
        head: "조립",
        show: five,
      }),
    ];

    const ucTo: Pt[] = [
      [340, 138],
      [340, 164],
    ];
    const bindPath: Pt[] = [
      [494, 155],
      [420, 177],
    ];
    const s4 = [
      ...moveAlong(ucTo, 3, (x, y) => [x, y] as Pt).map(p =>
        draw({ head: "바인딩", show: five, over: dot(p) })
      ),
      ...moveAlong(bindPath, 6, (x, y) => [x, y] as Pt).map(p =>
        draw({
          head: "바인딩",
          show: five,
          cls: { uc: "cmp" },
          over: dot(p, "act"),
        })
      ),
      draw({
        head: "바인딩",
        show: five,
        cls: { uc: "cmp", if: "cmp", impl: "cmp" },
        over:
          text(458, 190, "binds", "sm hot b") +
          line(494, 155, 420, 177, "wire hot"),
      }),
    ];

    const call: Pt[] = [
      [186, 155],
      [258, 123],
      [340, 138],
      [340, 164],
      [420, 177],
      [496, 155],
      [574, 166],
      [574, 226],
    ];
    const s5 = [
      ...moveAlong(call, 16, (x, y) => [x, y] as Pt).map(p =>
        draw({ head: "호출 흐름", show: five, over: dot(p, "bluebox") })
      ),
      draw({ head: "호출 흐름", show: five, cls: { room: "cmp" } }),
    ];

    return [
      sc(
        "feature:document-info:impl 과 core:data 의 화살표가 둘 다 core:domain 으로 모입니다.",
        s1
      ),
      sc(
        "feature:document-info:impl 플러그인은 core:domain 만 넣고 core:data 는 넣지 않습니다.",
        s2
      ),
      sc(
        "app:reader 가 feature:document-info:impl 과 core:data 를 조립합니다.",
        s3
      ),
      sc(
        "유스 케이스는 인터페이스를 받고, 구현 클래스는 어노테이션으로 그 인터페이스에 묶입니다.",
        s4
      ),
      sc(
        "호출은 Room 까지 이어지지만 구현 쪽 의존 화살표는 core:domain 을 향합니다.",
        s5
      ),
    ];
  },
};
