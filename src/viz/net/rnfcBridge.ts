import {
  along,
  box,
  clamp01,
  head,
  lanesSvg,
  onPath,
  seg,
  type Lane,
} from "./rnfcKit.ts";
import {
  arrow,
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const FRAME_X = 390;
export const LEGACY_PATH: [number, number][] = [
  [160, 100],
  [340, 140],
  [520, 100],
];
export const JSI_PATH: [number, number][] = [
  [160, 200],
  [230, 240],
  [300, 200],
];
export const replyX = (p: [number, number][]) => p[p.length - 1][0];

/** 네이티브 에서 JS 로 돌아오는 응답 길. */
const BACK: [number, number][] = [
  [575, 112],
  [575, 150],
  [55, 150],
  [55, 112],
];
const backWire = () =>
  line(575, 107, 575, 150, "wire dash") +
  line(575, 150, 62, 150, "wire dash") +
  arrow(55, 150, 55, 108, "wire dash");

const lowered = (s: string) => `<g transform="translate(0,50)">${s}</g>`;
const LIFT = 0.3;
const SLOT = (k: number): [number, number] => [304 + k * 26, 128];

const legacyScene = (): Scene => {
  const steps = tween(16, t => {
    let boxes = "";
    let chips = "";
    let queue = "";
    for (let k = 0; k < 4; k++) {
      const a = 0.03 + 0.09 * k;
      const u = seg(t, a, a + LIFT);
      const [sx, sy] = SLOT(k);
      queue += rect(sx - 10, sy - 10, 20, 20, "soft", 4);
      const arrived = u >= 1;
      const batch = seg(t, 0.5, 0.66);
      if (batch >= 1 || u <= 0) continue;
      const path: [number, number][] = arrived
        ? [
            [sx, sy],
            [440, 90],
            [520, 90],
          ]
        : [
            [90, 90],
            [290, 90],
            [sx, sy],
          ];
      const q = arrived ? batch : u;
      const [x, y] = onPath(path, q);
      chips += circle(x, y, 6, x > 190 ? "bluebox" : "act");
    }
    const reply = seg(t, 0.66, 1);
    if (reply > 0 && reply < 1) {
      const [x, y] = onPath(BACK, reply);
      chips += circle(x, y, 6, "bluebox");
    }
    const native = seg(t, 0.5, 0.66) >= 1;
    boxes =
      box(20, 90, 70, "JS", reply > 0.95) +
      box(120, 90, 140, "JSON 비슷한 메시지") +
      box(290, 90, 120, "비동기 브릿지") +
      box(520, 90, 110, "네이티브", native);
    const wires =
      arrow(90, 90, 112, 90, "wire") +
      arrow(260, 90, 282, 90, "wire") +
      arrow(410, 90, 512, 90, "wire") +
      backWire();
    return (
      head("예전 브릿지") +
      lowered(wires + queue + boxes + chips + text(315, 172, "응답", "sm mut"))
    );
  });
  return {
    svg: steps[15],
    steps,
    caption: "JSON 비슷한 메시지가 비동기 브릿지를 거쳐 오갑니다.",
    stepMs: 100,
  };
};

const jsiScene = (): Scene => {
  const steps = tween(12, t => {
    let chips = "";
    let native = false;
    for (let k = 0; k < 3; k++) {
      const a = 0.03 + 0.12 * k;
      const u = seg(t, a, a + 0.25);
      if (u > 0 && u < 1) {
        const [x, y] = onPath(
          [
            [90, 90],
            [520, 90],
          ],
          u
        );
        chips += circle(x, y, 6, "act");
      }
      if (u >= 1) native = true;
      const v = seg(t, a + 0.25, a + 0.55);
      if (v > 0 && v < 1) {
        const [x, y] = onPath(BACK, v);
        chips += circle(x, y, 6, "act");
      }
    }
    return (
      head("JSI") +
      lowered(
        arrow(90, 90, 512, 90, "wire hot") +
          backWire() +
          box(20, 90, 70, "JS", t > 0.85) +
          box(200, 90, 170, "C++ 객체 참조") +
          box(520, 90, 110, "네이티브", native) +
          chips
      )
    );
  });
  return {
    svg: steps[11],
    steps,
    caption: "JSI 에서는 JS 가 C++ 객체를 변환 없이 바로 부릅니다.",
    stepMs: 100,
  };
};

const TOP: Lane = {
  y: 50,
  name: "",
  nodes: [
    { x: 20, w: 60, label: "JS" },
    { x: 110, w: 55, label: "JSI" },
    { x: 250, w: 90, label: "Fabric" },
    { x: 470, w: 150, label: "네이티브 뷰" },
  ],
};
const BOT: Lane = {
  y: 220,
  name: "",
  nodes: [
    { x: 20, w: 60, label: "JS" },
    { x: 110, w: 55, label: "JSI" },
    { x: 250, w: 90, label: "TurboModules" },
    { x: 470, w: 150, label: "Swift · Kotlin" },
  ],
};

const newArchScene = (): Scene => {
  const steps = tween(14, t => {
    const spec = seg(t, 0, 0.2);
    const gen = seg(t, 0.2, 0.4);
    const run = seg(t, 0.4, 1);
    const stagger = [0, 1, 2].map(k => clamp01(run * 1.6 - k * 0.3));
    const ready = t >= 0.4;
    let g = head("New Architecture");
    g += arrow(160, 135, 192, 135, "wire");
    g +=
      line(245, 118, 285, 70, "wire faint") +
      line(245, 152, 285, 200, "wire faint");
    g += box(20, 135, 140, "타입 붙은 JS 스펙") + box(195, 135, 100, "Codegen");
    g += lanesSvg([TOP, BOT], run > 0 ? [stagger, stagger] : [null, null]);
    if (ready)
      g += rect(250, 33, 90, 34, "cmp") + rect(250, 203, 90, 34, "cmp");
    g += text(345, 139, "네이티브 인터페이스 코드", "sm mut", "start");
    if (spec > 0 && spec < 1) {
      const [x, y] = onPath(
        [
          [165, 135],
          [195, 135],
        ],
        spec
      );
      g += circle(x, y, 6, "act");
    }
    if (gen > 0 && gen < 1) {
      const [ax, ay] = onPath(
        [
          [245, 118],
          [290, 68],
        ],
        gen
      );
      const [bx, by] = onPath(
        [
          [245, 152],
          [290, 202],
        ],
        gen
      );
      g += circle(ax, ay, 6, "bluebox") + circle(bx, by, 6, "bluebox");
    }
    return g;
  });
  return {
    svg: steps[13],
    steps,
    caption:
      "Codegen 이 만든 인터페이스 위에서 Fabric 은 뷰를, TurboModules 는 모듈을 맡습니다.",
    stepMs: 100,
  };
};

const frame = (dA: number, dB: number): string => {
  const pa = along(LEGACY_PATH, dA);
  const pb = along(JSI_PATH, dB);
  let g = head("레이아웃 측정을 JS 에서 읽을 때");
  g +=
    rect(130, 30, 260, 245, "panel", 8) +
    rect(390, 30, 260, 245, "panel", 8) +
    text(260, 46, "프레임 1", "sm mut") +
    text(520, 46, "프레임 2", "sm mut");
  for (const y of [100, 140, 200, 240]) g += line(130, y, 650, y, "wire faint");
  g += line(...LEGACY_PATH[0], ...LEGACY_PATH[1], "wire dash");
  g += line(...LEGACY_PATH[1], ...LEGACY_PATH[2], "wire dash");
  g += line(...JSI_PATH[0], ...JSI_PATH[1], "wire dash");
  g += line(...JSI_PATH[1], ...JSI_PATH[2], "wire dash");
  g += text(14, 104, "예전 JS", "b sm", "start");
  g += text(14, 144, "네이티브", "sm mut", "start");
  g += text(14, 204, "동기 읽기 JS", "b sm", "start");
  g += text(14, 244, "네이티브", "sm mut", "start");
  g += text(replyX(LEGACY_PATH), 88, "결과 반영", "sm mut");
  g += text(replyX(JSI_PATH), 188, "결과 반영", "sm mut");
  g += circle(pa[0], pa[1], 6, "bluebox") + circle(pb[0], pb[1], 6, "act");
  return g;
};

export const viz: NetViz = {
  title: "React Native 의 JS 와 네이티브 연결",
  label:
    "예전 브릿지는 JSON 비슷한 메시지를 비동기로 주고받고, JSI 는 JS 가 C++ 객체를 직접 부르며, Codegen 이 만든 인터페이스 위에서 Fabric 과 TurboModules 가 일하고, 동기 레이아웃 읽기는 같은 프레임 안에 돌아온다",
  W: 680,
  H: 285,
  scenes(): Scene[] {
    const legLen = 400;
    const s4 = tween(9, t => frame(t * legLen, t * legLen));
    return [
      legacyScene(),
      jsiScene(),
      newArchScene(),
      {
        svg: s4[s4.length - 1],
        steps: s4,
        caption:
          "동기 레이아웃 읽기로 측정 결과가 같은 프레임 안에 돌아옵니다.",
        stepMs: 100,
      },
    ];
  },
};
