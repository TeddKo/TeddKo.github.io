import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const PW = 325;
const PH = 252;
const PY = 28;
const PX = [10, 345];

/** 화면 상태 막대 값: [입력값, 스크롤]. */
export const STATE = {
  before: [1, 0.6],
  mpaAfter: [0, 0] as [number, number],
  spaAfter: [1, 0.6],
};

type Chip = { x: number; y: number; w: number; label: string };
type P = {
  url: string;
  urlHot: boolean;
  doc: boolean;
  fill: [number, number, number];
  ring: number;
  dot: [number, number] | null;
  chips: Chip[];
  build: number;
  buildLabel: string;
  run: number;
  req: string;
  tag: string;
};

const F = (c: number, i: number, s: number): [number, number, number] => [
  c,
  i,
  s,
];
const FULL = F(1, STATE.before[0], STATE.before[1]);
const w = (p: Partial<P>): P => ({
  url: "/",
  urlHot: false,
  doc: true,
  fill: FULL,
  ring: 0,
  dot: null,
  chips: [],
  build: 0,
  buildLabel: "",
  run: 0,
  req: "",
  tag: "",
  ...p,
});

const lane = (px: number, y: number): [number, number][] => [
  [px + 286, y],
  [px + 212, y],
];
const REQ = (px: number): [number, number][] => [
  [px + 174, PY + 130],
  [px + 240, PY + 130],
];
const CLICK = (px: number): [number, number] => [px + 150, PY + 197];
const PUSH = (px: number): [number, number][] => [
  [px + 150, PY + 197],
  [px + 170, PY + 197],
  [px + 170, PY + 52],
];

const chip = (c: Chip) =>
  rect(c.x - c.w / 2, c.y - 9, c.w, 18, "bluebox", 4) +
  text(c.x, c.y + 4, c.label, "sm b inv");

function panel(px: number, name: string, shell: string, p: P): string {
  let g =
    rect(px, PY, PW, PH, "panel", 8) + text(px + PW / 2, PY + 20, name, "h");
  g += arrow(px + 174, PY + 130, px + 249, PY + 130, "wire faint");
  g += arrow(px + 249, PY + 168, px + 175, PY + 168, "wire faint");
  g += rect(px + 10, PY + 34, 164, 192, "panel", 6);
  g += rect(px + 18, PY + 42, 148, 20, p.urlHot ? "cmp" : "box", 4);
  g += text(px + 24, PY + 56, p.url, "mono sm", "start");
  if (p.doc) {
    g +=
      rect(px + 18, PY + 70, 148, 18, "panel", 3) +
      text(px + 92, PY + 83, p.run > 0 ? "JS 파싱·실행" : shell, "sm mut");
    if (p.run > 0) {
      g += rect(px + 18, PY + 90, 148, 6, "panel", 3);
      g += rect(px + 18, PY + 90, 148 * p.run, 6, "act", 3);
    }
    const rows: [string, number, string, number][] = [
      ["내용", PY + 112, "bluebox", p.fill[0]],
      ["입력값", PY + 140, "act", p.fill[1]],
      ["스크롤", PY + 168, "act", p.fill[2]],
    ];
    for (const [label, y, cls, f] of rows) {
      g += text(px + 22, y + 4, label, "sm mut", "start");
      g += rect(px + 64, y - 7, 98, 14, "panel", 3);
      if (f > 0.02) g += rect(px + 64, y - 7, 98 * f, 14, cls, 3);
    }
    g +=
      rect(px + 18, PY + 186, 148, 22, "box", 5) +
      text(px + 70, PY + 201, "링크 /orders", "mono sm");
  } else g += rect(px + 18, PY + 70, 148, 148, "off", 4);
  g += rect(px + 250, PY + 96, 68, 112, "panel", 6);
  g += text(px + 284, PY + 114, "서버", "b");
  if (p.build > 0) {
    g += rect(px + 256, PY + 128, 56, 12, "panel", 3);
    g += rect(px + 256, PY + 128, 56 * p.build, 12, "bluebox", 3);
    g += text(px + 284, PY + 156, p.buildLabel, "sm mut");
  }
  if (p.req) g += text(px + 212, PY + 120, p.req, "sm mut");
  if (p.tag) g += text(px + PW / 2, PY + PH - 9, p.tag, "sm b hot");
  for (const c of p.chips) g += chip(c);
  if (p.ring) g += circle(...CLICK(px), p.ring, "wire ink");
  if (p.dot) g += circle(p.dot[0], p.dot[1], 5, "box");
  return g;
}

const legend =
  rect(130, 292, 22, 12, "act", 3) +
  text(158, 302, "화면 상태·JS 실행", "sm mut", "start") +
  rect(274, 292, 22, 12, "bluebox", 3) +
  text(302, 302, "화면 내용·내려받은 파일", "sm mut", "start") +
  circle(480, 298, 5, "box") +
  text(490, 302, "요청·클릭", "sm mut", "start");

const draw = (a: P, b: P) =>
  panel(PX[0], "MPA", "HTML 문서", a) +
  panel(PX[1], "SPA", "HTML 셸", b) +
  legend;

const dotAlong = (path: [number, number][], n: number, base: Partial<P>) =>
  moveAlong(path, n, (x, y) => w({ ...base, dot: [x, y] }));
const chipAlong = (
  px: number,
  n: number,
  label: string,
  wd: number,
  base: Partial<P>
) =>
  moveAlong(lane(px, PY + 168), n, (x, y) =>
    w({ ...base, chips: [{ x, y, w: wd, label }] })
  );

function scene1(): [P[], P[]] {
  const m = (px: number) => {
    const b = { doc: false, fill: F(0, 0, 0) };
    return [
      ...dotAlong(REQ(px), 3, { ...b, req: "GET /" }),
      ...tween(3, f =>
        w({ ...b, req: "GET /", build: f, buildLabel: "HTML 전체" })
      ),
      ...chipAlong(px, 5, "HTML 전체", 60, {
        ...b,
        build: 1,
        buildLabel: "HTML 전체",
      }),
      w({ fill: F(0, 0, 0) }),
      w({ fill: F(1, 0, 0) }),
    ];
  };
  const s = (px: number) => {
    const b = { doc: false, fill: F(0, 0, 0) };
    const one = moveAlong(lane(px, PY + 168), 5, (x, y) => ({
      x,
      y,
      w: 52,
      label: "HTML 셸",
    }));
    const two = moveAlong(lane(px, PY + 190), 5, (x, y) => ({
      x,
      y,
      w: 52,
      label: "JS 번들",
    }));
    return [
      ...dotAlong(REQ(px), 3, { ...b, req: "GET /" }),
      ...one.map((c, i) => w({ ...b, chips: [c, two[i]] })),
      w({ fill: F(0, 0, 0) }),
      ...tween(4, f => w({ fill: F(0, 0, 0), run: f })),
      ...dotAlong(REQ(px), 4, { fill: F(0, 0, 0), run: 1, req: "/api/orders" }),
      ...tween(2, f =>
        w({ fill: F(0, 0, 0), run: 1, build: f, buildLabel: "JSON" })
      ),
      ...chipAlong(px, 5, "JSON", 40, {
        fill: F(0, 0, 0),
        run: 1,
        build: 1,
        buildLabel: "JSON",
      }),
      ...tween(3, f => w({ fill: F(f, 0, 0), run: 1 })),
    ];
  };
  return [m(PX[0]), s(PX[1])];
}

function scene2(): [P[], P[]] {
  const a = tween(6, f =>
    w({ fill: F(1, STATE.before[0] * f, STATE.before[1] * f) })
  );
  return [a, a];
}

function scene3(): [P[], P[]] {
  const ring = (n: number) =>
    tween(3, f => w({ ring: lerp(3, 9, f), url: "/" }));
  const m = (px: number) => [
    ...ring(px),
    ...dotAlong(REQ(px), 5, { req: "GET /orders" }),
    ...Array(2).fill(w({ dot: REQ(px)[1], req: "GET /orders" })),
  ];
  const s = (px: number) => [
    ...ring(px),
    ...dotAlong(PUSH(px), 5, { tag: "pushState 로 URL 변경" }),
    ...Array(2).fill(
      w({ url: "/orders", urlHot: true, tag: "pushState 로 URL 변경" })
    ),
  ];
  return [m(PX[0]), s(PX[1])];
}

function scene4(): [P[], P[]] {
  const m = (px: number) => [
    ...tween(4, f => w({ build: f, buildLabel: "HTML 전체" })),
    ...chipAlong(px, 5, "HTML 전체", 60, { build: 1, buildLabel: "HTML 전체" }),
    ...tween(3, f =>
      w({
        url: "/orders",
        doc: f < 1,
        fill: F(1 - f, STATE.before[0] * (1 - f), STATE.before[1] * (1 - f)),
      })
    ),
  ];
  const s = (px: number) => {
    const b = { url: "/orders" };
    const end = {
      ...b,
      build: 1,
      buildLabel: "JSON",
      chips: [{ x: px + 212, y: PY + 168, w: 40, label: "JSON" }],
    };
    return [
      ...dotAlong(REQ(px), 4, { ...b, req: "/api/orders" }),
      ...tween(2, f => w({ ...b, build: f, buildLabel: "JSON" })),
      ...chipAlong(px, 5, "JSON", 40, { ...b, build: 1, buildLabel: "JSON" }),
      w(end),
    ];
  };
  return [m(PX[0]), s(PX[1])];
}

function scene5(): [P[], P[]] {
  const m = [
    w({ url: "/orders", fill: F(0, ...STATE.mpaAfter) }),
    ...tween(6, f => w({ url: "/orders", fill: F(f, ...STATE.mpaAfter) })),
    ...Array(3).fill(
      w({ url: "/orders", fill: F(1, ...STATE.mpaAfter), tag: "상태 초기화" })
    ),
  ];
  const chipEnd: Chip = { x: PX[1] + 212, y: PY + 168, w: 40, label: "JSON" };
  const s = [
    ...tween(2, f =>
      w({
        url: "/orders",
        fill: F(1 - f, ...(STATE.before as [number, number])),
        chips: [chipEnd],
      })
    ),
    ...tween(6, f =>
      w({ url: "/orders", fill: F(f, ...(STATE.spaAfter as [number, number])) })
    ),
    ...Array(2).fill(w({ url: "/orders", tag: "상태 유지" })),
  ];
  return [m, s];
}

export const viz: NetViz = {
  title: "MPA 와 SPA 는 이동할 때 무엇이 달라질까",
  label:
    "MPA 는 이동마다 문서 전체를 교체하고 SPA 는 JSON 으로 바뀐 영역만 갱신하는 과정",
  W: 680,
  H: 312,
  scenes(): Scene[] {
    const defs: [[P[], P[]], string, number][] = [
      [
        scene1(),
        "처음 접속에서 MPA 는 HTML 문서를, SPA 는 셸과 JS 번들을 받습니다.",
        100,
      ],
      [scene2(), "입력값과 스크롤 같은 화면 상태가 쌓입니다.", 100],
      [
        scene3(),
        "링크를 누르면 MPA 는 서버로 요청하고 SPA 는 URL 만 바꿉니다.",
        100,
      ],
      [
        scene4(),
        "MPA 는 HTML 전체가 와서 문서가 비워지고 SPA 는 JSON 만 옵니다.",
        100,
      ],
      [scene5(), "MPA 는 상태가 비고 SPA 는 내용 영역만 다시 채워집니다.", 100],
    ];
    return defs.map(([[a, b], caption, stepMs]) => {
      const n = Math.max(a.length, b.length);
      const at = (arr: P[], i: number) => arr[Math.min(i, arr.length - 1)];
      const steps = Array.from({ length: n }, (_, i) =>
        draw(at(a, i), at(b, i))
      );
      return { svg: steps[n - 1], steps, stepMs, caption };
    });
  },
};
