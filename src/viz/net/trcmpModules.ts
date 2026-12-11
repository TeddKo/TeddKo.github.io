import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
type Box = { x: number; y: number; w: number; h: number; l: string };
type Seg = [P, P];

const B: Record<string, Box> = {
  and: { x: 170, y: 6, w: 120, h: 26, l: "androidApp" },
  ios: { x: 390, y: 6, w: 120, h: 26, l: "iOS 앱" },
  app: { x: 265, y: 60, w: 150, h: 30, l: "app:reader" },
  home: { x: 8, y: 126, w: 140, h: 40, l: "feature:home:impl" },
  rd: { x: 214, y: 126, w: 140, h: 40, l: "feature:reader:impl" },
  dom: { x: 410, y: 126, w: 110, h: 40, l: "core:domain" },
  dat: { x: 566, y: 126, w: 106, h: 40, l: "core:data" },
  api: { x: 96, y: 206, w: 120, h: 28, l: "feature:*:api" },
  ui: { x: 250, y: 206, w: 100, h: 28, l: "core:ui" },
  com: { x: 60, y: 262, w: 560, h: 28, l: "core:common" },
};

const E: Record<string, Seg> = {
  a2app: [
    [250, 32],
    [300, 58],
  ],
  i2app: [
    [430, 32],
    [380, 58],
  ],
  app2rd: [
    [300, 90],
    [284, 124],
  ],
  app2home: [
    [290, 90],
    [110, 124],
  ],
  app2dat: [
    [390, 90],
    [600, 124],
  ],
  rd2dom: [
    [356, 134],
    [408, 134],
  ],
  dat2dom: [
    [564, 152],
    [522, 152],
  ],
  rd2ui: [
    [300, 166],
    [300, 204],
  ],
  home2api: [
    [100, 166],
    [140, 204],
  ],
  rd2api: [
    [240, 166],
    [170, 204],
  ],
  dom2com: [
    [465, 166],
    [465, 260],
  ],
  dat2com: [
    [610, 166],
    [610, 260],
  ],
  ui2com: [
    [300, 234],
    [300, 260],
  ],
  api2com: [
    [156, 234],
    [156, 260],
  ],
};

const CORE = ["app", "home", "rd", "dom", "dat"];
const CORE_E = ["app2rd", "app2home", "app2dat", "rd2dom", "dat2dom"];

type St = {
  boxes: string[];
  edges: string[];
  lit?: string[];
  dots?: { p: P; cls?: string }[];
  under?: string;
  over?: string;
};

function draw(s: St): string {
  let g = "";
  s.edges.forEach(k => {
    const [a, b] = E[k];
    g += arrow(
      a[0],
      a[1],
      b[0],
      b[1],
      k === "rd2dom" || k === "dat2dom" ? "wire" : "wire faint"
    );
  });
  g += s.under ?? "";
  s.boxes.forEach(k => {
    const b = B[k];
    g += rect(b.x, b.y, b.w, b.h, s.lit?.includes(k) ? "cmp" : "box", 6);
  });
  (s.dots ?? []).forEach(d => (g += circle(d.p[0], d.p[1], 6, d.cls ?? "act")));
  s.boxes.forEach(k => {
    const b = B[k];
    g += text(b.x + b.w / 2, b.y + b.h / 2 + 4, b.l, "sm b");
  });
  return g + (s.over ?? "");
}

const go = (seg: Seg, n: number) => moveAlong(seg, n, (x, y) => [x, y] as P);

/** 꺾은선 pts 의 앞쪽 t(0~1) 만큼을 그린 선분들과 끝점. */
function grow(pts: P[], t: number): { segs: Seg[]; head: P } {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  const segs: Seg[] = [];
  let head = pts[0];
  for (let i = 0; i < len.length; i++) {
    const u = Math.min(1, d / len[i]);
    head = [
      pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u,
      pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u,
    ];
    segs.push([pts[i], head]);
    d -= len[i];
    if (d <= 0) break;
  }
  return { segs, head };
}

const hot = (segs: Seg[]) =>
  segs.map(([a, b]) => line(a[0], a[1], b[0], b[1], "wire hot")).join("");
const blockMark = (p: P, lx: number, ly: number) =>
  circle(p[0], p[1], 9, "act") +
  text(p[0], p[1] + 4, "×", "b inv") +
  text(lx, ly, "빌드 실패", "sm b hot");

const scene = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 80,
  caption,
});

export const viz: NetViz = {
  title: "모듈 의존이 이어지고 막히는 길",
  label:
    "androidApp 과 iOS 앱이 app:reader 로 들어가 core:common 까지 내려가는 모듈 골격, feature 에서 core:data 로 직접 거는 의존은 빌드 실패로 막힌다",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const ALL = Object.keys(B);
    const ALL_E = Object.keys(E);
    const f1 = (lit: string[], dots: P[]) =>
      draw({ boxes: ALL, edges: ALL_E, lit, dots: dots.map(p => ({ p })) });
    const s1: string[] = [];
    const L0 = ["and", "ios"];
    const L1 = [...L0, "app"];
    const L2 = [...L1, "rd", "home", "dat"];
    const L3 = [...L2, "ui", "api", "dom"];
    const a1 = go(E.a2app, 5);
    const b1 = go(E.i2app, 5);
    a1.forEach((p, i) => s1.push(f1(L0, [p, b1[i]])));
    const a2 = go(E.app2rd, 5);
    const b2 = go(E.app2dat, 5);
    const c2 = go(E.app2home, 5);
    a2.forEach((p, i) => s1.push(f1(L1, [p, b2[i], c2[i]])));
    const a3 = go(E.rd2ui, 4);
    const b3 = go(E.dat2dom, 4);
    const c3 = go(E.home2api, 4);
    a3.forEach((p, i) => s1.push(f1(L2, [p, b3[i], c3[i]])));
    const a4 = go(E.ui2com, 5);
    const b4 = go(E.dom2com, 5);
    const c4 = go(E.api2com, 5);
    a4.forEach((p, i) => s1.push(f1(L3, [p, b4[i], c4[i]])));
    s1.push(f1([...L3, "com"], []));

    const core = (
      lit: string[],
      dots: { p: P; cls?: string }[],
      under = "",
      over = "",
      extraE: string[] = []
    ) =>
      '<g transform="translate(0,34)">' +
      draw({
        boxes: CORE,
        edges: [...CORE_E, ...extraE],
        lit,
        dots,
        under,
        over,
      }) +
      "</g>";

    const plan: P[] = [
      [284, 166],
      [284, 200],
      [619, 200],
    ];
    const planned =
      line(284, 166, 284, 200, "wire dash faint") +
      line(284, 200, 619, 200, "wire dash faint") +
      arrow(619, 200, 619, 168, "wire dash faint");
    const stop: P[] = [
      [284, 166],
      [284, 200],
      [470, 200],
    ];
    const s2 = tween(9, t => {
      const { segs, head } = grow(stop, t);
      return core([], [{ p: head }], planned + hot(segs));
    });
    const endS2 = grow(stop, 1);
    s2.push(
      core([], [], planned + hot(endS2.segs), blockMark(endS2.head, 470, 228))
    );
    s2.push(
      core([], [], planned + hot(endS2.segs), blockMark(endS2.head, 470, 228))
    );
    void plan;

    const link = line(522, 134, 564, 134, "wire hot");
    const up = moveAlong(
      [
        [611, 126],
        [611, 75],
        [417, 75],
      ],
      7,
      (x, y) => core(["dat"], [{ p: [x, y] }])
    );
    const down = moveAlong(
      [
        [400, 90],
        [450, 124],
      ],
      4,
      (x, y) => core(["dat", "app"], [{ p: [x, y], cls: "bluebox" }])
    );
    const s3 = [...up, ...down, core(["dat", "app", "dom"], [], link)];

    const run = moveAlong(
      [
        [356, 134],
        [408, 134],
        [522, 134],
        [564, 134],
      ],
      9,
      (x, y) =>
        core(
          [...(x >= 410 ? ["dom"] : []), ...(x >= 560 ? ["dat"] : [])],
          [{ p: [x, y] }],
          link
        )
    );
    const s4 = [...run, core(["dom", "dat"], [], link)];

    const hs: P[] = [
      [150, 146],
      [186, 146],
    ];
    const planH = arrow(150, 146, 212, 146, "wire dash faint");
    const s5 = tween(7, t => {
      const { segs, head } = grow(hs, t);
      return core([], [{ p: head }], planH + hot(segs));
    });
    const endS5 = grow(hs, 1);
    s5.push(
      core([], [], planH + hot(endS5.segs), blockMark(endS5.head, 181, 196))
    );
    s5.push(
      core([], [], planH + hot(endS5.segs), blockMark(endS5.head, 181, 196))
    );

    return [
      scene(
        s1,
        "androidApp 과 iOS 앱의 점이 app:reader 로 들어가 화살표를 따라 core:common 까지 내려갑니다."
      ),
      scene(
        s2,
        "reader impl 에서 core:data 로 뻗던 의존 화살표가 닿기 전에 끊기고 빌드 실패가 표시됩니다."
      ),
      scene(s3, "app:reader 가 core:data 구현을 core:domain 에 연결합니다."),
      scene(
        s4,
        "연결된 뒤에는 reader impl 의 요청이 core:domain 을 지나 core:data 구현에 닿습니다."
      ),
      scene(
        s5,
        "home impl 에서 reader impl 로 뻗던 화살표도 끊기고 빌드 실패가 표시됩니다."
      ),
    ];
  },
};
