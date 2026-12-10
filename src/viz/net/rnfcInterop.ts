import {
  box,
  clamp01,
  head,
  laneScene,
  onPath,
  seg,
  type Lane,
} from "./rnfcKit.ts";
import {
  arrow,
  circle,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const C1 = { x: 120, w: 100 };
const C2 = { x: 260, w: 170 };
const C3 = { x: 480, w: 150 };
const V1 = { x: 135, w: 95 };

const lane = (
  y: number,
  name: string,
  nodes: { x: number; w: number; label: string }[]
): Lane => ({ y, name, nodes });

const TURBO: Lane = lane(140, "", [
  { ...C1, label: "JS" },
  { ...C2, label: "TurboModules" },
  { ...C3, label: "Swift · Kotlin" },
]);

const VIEW: Lane[] = [
  lane(60, "React Native", [
    { ...V1, label: "네이티브 뷰" },
    { ...C3, label: "화면" },
  ]),
  lane(124, "Flutter", [
    { ...V1, label: "네이티브 뷰" },
    { ...C2, label: "platform view" },
    { ...C3, label: "Flutter 화면" },
  ]),
  lane(188, "UIKit → Compose", [
    { ...V1, label: "UIKit 뷰" },
    { ...C3, label: "Compose 화면" },
  ]),
  lane(252, "Compose → SwiftUI", [
    { ...V1, label: "Compose 화면" },
    { ...C3, label: "SwiftUI 화면" },
  ]),
];

const SWIFT: Lane[] = [
  lane(70, "지금까지", [
    { ...C1, label: "Kotlin" },
    { ...C2, label: "Objective-C 헤더" },
    { ...C3, label: "Swift" },
  ]),
  lane(140, "Kotlin 2.4", [
    { ...C1, label: "suspend 함수" },
    { ...C2, label: "Swift export (Alpha)" },
    { ...C3, label: "Swift async" },
  ]),
  lane(210, "", [
    { ...C1, label: "Flow" },
    { ...C2, label: "Swift export (Alpha)" },
    { ...C3, label: "AsyncSequence" },
  ]),
];

const SM = 75;
const stream = (t: number, k: number, gap = 0.25) => clamp01(t * 1.5 - k * gap);

const turboScene = (): Scene =>
  laneScene(
    "React Native",
    "JS 호출이 TurboModules 를 거쳐 Swift·Kotlin 에 닿습니다.",
    [TURBO],
    t => [[0, 1, 2].map(k => stream(t, k))],
    12,
    "",
    SM
  );

const FLUTTER = {
  dart: box(20, 125, 80, "Dart"),
  native: (lit: boolean) => box(520, 125, 110, "네이티브 코드", lit),
};
const CHANNEL: [number, number][] = [
  [100, 125],
  [205, 60],
  [385, 60],
  [520, 125],
];
const FFI: [number, number][] = [
  [100, 125],
  [250, 190],
  [340, 190],
  [520, 125],
];

const flutterScene = (): Scene => {
  const steps = tween(14, t => {
    let chips = "";
    let lit = false;
    [0, 1].forEach(k => {
      const u = seg(t, 0.02 + 0.28 * k, 0.55 + 0.28 * k);
      if (u >= 1) lit = true;
      if (u <= 0 || u >= 1) return;
      const [x, y] = onPath(CHANNEL, u);
      chips +=
        x < 210
          ? circle(x, y, 6, "act")
          : rect(x - 9, y - 6, 18, 12, "bluebox", 2);
    });
    [0, 1].forEach(k => {
      const u = seg(t, 0.02 + 0.22 * k, 0.32 + 0.22 * k);
      if (u >= 1) lit = true;
      if (u <= 0 || u >= 1) return;
      const [x, y] = onPath(FFI, u);
      chips += circle(x, y, 6, "act");
    });
    return (
      head("Flutter") +
      arrow(100, 125, 207, 62, "wire") +
      arrow(380, 60, 517, 120, "wire") +
      arrow(100, 125, 247, 188, "wire") +
      arrow(340, 190, 517, 130, "wire") +
      FLUTTER.dart +
      box(210, 60, 170, "platform channel") +
      box(250, 190, 90, "FFI") +
      FLUTTER.native(lit) +
      chips
    );
  });
  return {
    svg: steps[13],
    steps,
    caption: "Dart 호출이 platform channel 이나 FFI 로 건너갑니다.",
    stepMs: SM,
  };
};

const TOPP: [number, number][] = [
  [160, 125],
  [208, 55],
  [340, 55],
  [470, 55],
];
const BOTP: [number, number][] = [
  [160, 125],
  [190, 195],
  [300, 195],
  [335, 195],
  [445, 195],
  [485, 195],
];

const expectScene = (): Scene => {
  const steps = tween(14, t => {
    let chips = "";
    let top = false;
    let bot = false;
    [0, 1].forEach(k => {
      const u = seg(t, 0.02 + 0.25 * k, 0.6 + 0.25 * k);
      if (u >= 1) {
        top = true;
        bot = true;
      }
      if (u <= 0 || u >= 1) return;
      const [ax, ay] = onPath(TOPP, u);
      const [bx, by] = onPath(BOTP, u);
      chips +=
        circle(ax, ay, 6, "act") +
        circle(bx, by, 6, bx > 340 ? "bluebox" : "act");
    });
    return (
      head("Compose Multiplatform") +
      arrow(160, 125, 205, 59, "wire") +
      arrow(160, 125, 187, 191, "wire") +
      arrow(340, 55, 470, 55, "wire") +
      arrow(300, 195, 332, 195, "wire") +
      arrow(445, 195, 482, 195, "wire") +
      box(20, 125, 140, "공통 Kotlin · expect") +
      box(210, 55, 130, "actual · Android") +
      box(470, 55, 160, "Android Kotlin", top) +
      box(190, 195, 110, "actual · iOS") +
      box(335, 195, 110, "Kotlin/Native") +
      box(485, 195, 145, "C · Objective-C", bot) +
      chips
    );
  });
  return {
    svg: steps[13],
    steps,
    caption:
      "Android 는 변환 없이, iOS 는 Kotlin/Native 를 거쳐 C 와 Objective-C 로 닿습니다.",
    stepMs: SM,
  };
};

/** 중간 노드 왼쪽(q=hold)에서 구간 [a, b] 동안 머물렀다가 끝까지 가는 진행도. */
const hold = (t: number, a: number, b: number, q = 0.33) =>
  t < a ? (t / a) * q : t < b ? q : q + ((t - b) / (1 - b)) * (1 - q);

const viewScene = (): Scene => {
  const stall = (t: number) => t >= 0.25 && t < 0.7;
  return laneScene(
    "네이티브 뷰 끼워 넣기",
    "platform view 는 자체 렌더러 위에 끼워 넣는 구조라 비용이 따릅니다.",
    VIEW,
    t => [t, hold(t, 0.25, 0.7), t, t],
    14,
    t => (stall(t) ? text(345, 124 + 32, "비용", "sm hot b") : ""),
    SM
  );
};

const swiftScene = (): Scene => {
  return laneScene(
    "Kotlin 에서 Swift 로",
    "suspend 는 async 로, Flow 는 AsyncSequence 로 건너갑니다.",
    SWIFT,
    t => [t, hold(t, 0.35, 0.65), [0, 1, 2].map(k => stream(t, k))],
    14,
    t =>
      t >= 0.35 && t < 0.65 ? text(345, 140 + 32, "await", "sm hot b") : "",
    SM
  );
};

export const viz: NetViz = {
  title: "네이티브 코드와 뷰 연결",
  label:
    "React Native 는 TurboModules, Flutter 는 platform channel 과 FFI, Compose Multiplatform 은 expect 와 actual 로 네이티브를 부르고, 네이티브 뷰 끼워 넣기와 Swift export 경로도 다르다",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      turboScene(),
      flutterScene(),
      expectScene(),
      viewScene(),
      swiftScene(),
    ];
  },
};
