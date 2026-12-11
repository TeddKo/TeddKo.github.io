import { clamp01, head, inkRect, lanesSvg, seg, type Lane } from "./rnfcKit.ts";
import {
  arrow,
  line,
  lerp,
  rect,
  text,
  tween,
  circle,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Look = "native" | "paint" | "compose";

/** 화면 안 위젯 6개의 [x, y, w, h]. */
export const WIDGETS: [number, number, number, number][] = [
  [12, 12, 166, 22],
  [12, 46, 100, 28],
  [12, 86, 166, 20],
  [12, 112, 166, 20],
  [12, 138, 166, 20],
  [12, 172, 120, 22],
];
const SW = 190;
const SH = 210;

/** 화면 틀 하나. native 는 위젯이 하나씩 자라고, paint 와 compose 는 위에서 아래로 칠해진다. */
function screen(
  x: number,
  y: number,
  k: number,
  look: Look,
  p: number
): string {
  let g = rect(x, y, SW * k, SH * k, "box", 8);
  WIDGETS.forEach(([wx, wy, ww, wh], i) => {
    const X = x + wx * k;
    const Y = y + wy * k;
    if (look === "native") {
      const a = seg(p, i * 0.12, i * 0.12 + 0.3);
      if (a > 0) g += rect(X, Y, ww * k * a, wh * k, "bluebox", 4);
    } else {
      const h = clamp01((p * SH - wy) / wh) * wh * k;
      if (h > 0.5)
        g +=
          look === "paint"
            ? rect(X, Y, ww * k, h, "act", 3)
            : inkRect(X, Y, ww * k, h, 3);
    }
  });
  if (look !== "native" && p > 0 && p < 1)
    g += line(x, y + p * SH * k, x + SW * k, y + p * SH * k, "wire hot");
  return g;
}

const SX = 450;
const SY = 36;
const CY = SY + SH / 2;

const lane = (name: string, nodes: Lane["nodes"], dot?: Lane["dot"]): Lane => ({
  y: CY,
  name,
  nodes,
  dot,
});

const RN = lane(
  "",
  [
    { x: 20, w: 90, label: "JS · Hermes" },
    { x: 130, w: 55, label: "JSI" },
    { x: 205, w: 85, label: "Fabric" },
  ],
  q => (q > 0.7 ? "bluebox" : "act")
);

const sweepLane = (a: string, b: string, bw: number): Lane =>
  lane("", [
    { x: 20, w: 120, label: a },
    { x: 190, w: bw, label: b },
  ]);

const paintScene = (
  title: string,
  caption: string,
  l: Lane,
  look: Look,
  done: string
): Scene => {
  const end = l.nodes[1];
  const steps = tween(12, t => {
    const p = seg(t, 0.35, 1);
    const blank = p < 0.04 && look === "paint";
    return (
      head(title) +
      lanesSvg([l], [t < 0.35 ? seg(t, 0, 0.35) : null]) +
      (t < 0.35 ? "" : rect(end.x, CY - 17, end.w, 34, "cmp")) +
      arrow(end.x + end.w + 6, CY, SX - 8, CY, "wire") +
      screen(SX, SY, 1, look, p) +
      text(SX + SW / 2, SY + SH + 22, blank ? "빈 서피스" : done, "b")
    );
  });
  return { svg: steps[11], steps, caption, stepMs: 100 };
};

const rnScene = (): Scene => {
  const steps = tween(14, t => {
    const p = seg(t, 0.4, 1);
    const fab = RN.nodes[2];
    let g =
      head("React Native") +
      lanesSvg([RN], [t < 0.4 ? seg(t, 0, 0.4) : null]) +
      (t < 0.4 ? "" : rect(fab.x, CY - 17, fab.w, 34, "cmp"));
    let chips = "";
    WIDGETS.forEach(([wx, wy, , wh], i) => {
      const to: [number, number] = [SX + wx + 20, SY + wy + wh / 2];
      const q = seg(p, i * 0.12, i * 0.12 + 0.3);
      g += line(292, CY, to[0] - 6, to[1], "wire faint");
      if (q > 0 && q < 1)
        chips += circle(lerp(292, to[0], q), lerp(CY, to[1], q), 5, "bluebox");
    });
    return (
      g +
      screen(SX, SY, 1, "native", p) +
      chips +
      text(SX + SW / 2, SY + SH + 22, "네이티브 뷰", "b")
    );
  });
  return {
    svg: steps[13],
    steps,
    caption: "JS 가 JSI 와 Fabric 을 거쳐 네이티브 뷰를 만듭니다.",
    stepMs: 100,
  };
};

const MINI = [
  {
    name: "React Native",
    end: "네이티브 뷰",
    look: "native" as Look,
    cls: "blue",
  },
  { name: "Flutter", end: "직접 그린 화면", look: "paint" as Look, cls: "hot" },
  {
    name: "CMP · Android",
    end: "Jetpack Compose",
    look: "compose" as Look,
    cls: "",
  },
  { name: "CMP · iOS", end: "Skia 캔버스", look: "paint" as Look, cls: "hot" },
];

const compareScene = (): Scene => {
  const k = 0.68;
  const steps = tween(10, t => {
    let g = head("화면을 만드는 세 가지 방식");
    MINI.forEach((m, i) => {
      const x = 25 + i * 165;
      g += screen(x, 34, k, m.look, seg(t, 0, 1));
      g += text(x + (SW * k) / 2, 34 + SH * k + 20, m.name, "b");
      g += text(
        x + (SW * k) / 2,
        34 + SH * k + 38,
        m.end,
        `b sm ${m.cls}`.trim()
      );
    });
    const legend: [string, string][] = [
      ["bluebox", "플랫폼 위젯"],
      ["act", "직접 그림"],
      ["ink", "Jetpack Compose"],
    ];
    legend.forEach(([c, s], i) => {
      const x = 120 + i * 170;
      g +=
        c === "ink" ? inkRect(x, 252, 12, 12, 2) : rect(x, 252, 12, 12, c, 2);
      g += text(x + 18, 262, s, "sm", "start");
    });
    return g;
  });
  return {
    svg: steps[9],
    steps,
    caption:
      "끝 상태가 플랫폼 위젯, 직접 그린 화면, Jetpack Compose 로 묶입니다.",
    stepMs: 100,
  };
};

export const viz: NetViz = {
  title: "화면을 그리는 경로",
  label:
    "React Native 는 JSI 와 Fabric 을 거쳐 플랫폼 위젯을 만들고, Flutter 와 iOS 의 Compose Multiplatform 은 빈 서피스를 직접 그리고, Android 의 Compose Multiplatform 은 Jetpack Compose 가 그린다",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      rnScene(),
      paintScene(
        "Flutter",
        "플랫폼이 준 빈 서피스를 Impeller 가 직접 그립니다.",
        sweepLane("Dart 위젯 트리", "Impeller", 100),
        "paint",
        "직접 그린 화면"
      ),
      paintScene(
        "Compose Multiplatform · Android",
        "Android 에서는 Jetpack Compose 가 그립니다.",
        sweepLane("공통 Kotlin", "Jetpack Compose", 130),
        "compose",
        "Jetpack Compose"
      ),
      paintScene(
        "Compose Multiplatform · iOS",
        "iOS 에서는 Skiko 위 Skia 캔버스에 그립니다.",
        sweepLane("공통 Kotlin", "Skiko", 100),
        "paint",
        "Skia 캔버스"
      ),
      compareScene(),
    ];
  },
};
