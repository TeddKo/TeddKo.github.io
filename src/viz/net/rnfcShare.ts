import { head, seg } from "./rnfcKit.ts";
import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const ROWS = [
  { y: 66, name: "화면 1", ui: true },
  { y: 104, name: "화면 2", ui: true },
  { y: 142, name: "화면 3", ui: true },
  { y: 196, name: "로직", ui: false },
];
const STOPS = [
  { x: 140, label: "로직만" },
  { x: 340, label: "화면 단위" },
  { x: 540, label: "앱 전체" },
];
const SM = 120;

/** 한 행. s 가 0 이면 플랫폼별 두 칸, 1 이면 가운데에서 퍼진 공유 막대. */
function row(y: number, ui: boolean, s: number): string {
  let g =
    rect(90, y - 15, 245, 30, "box", 4) + rect(345, y - 15, 245, 30, "box", 4);
  if (ui)
    g +=
      text(212, y + 4, "Compose", "b sm") + text(467, y + 4, "SwiftUI", "b sm");
  if (s > 0) {
    const w = 500 * s;
    g += rect(340 - w / 2, y - 15, w, 30, "act", 4);
    if (s > 0.8)
      g += text(
        340,
        y + 4,
        ui ? "Compose Multiplatform" : "공통 Kotlin",
        "b inv"
      );
  }
  return g;
}

function slider(pos: number): string {
  let g = line(140, 250, 540, 250, "wire");
  const near = Math.round(pos);
  STOPS.forEach((s, i) => {
    g += circle(s.x, 250, 4, "box");
    g += text(s.x, 274, s.label, i === near ? "b sm hot" : "sm mut");
  });
  return g + circle(140 + pos * 200, 250, 7, "act");
}

const frame = (s: number[], pos: number): string => {
  let g = head("KMP 공유 범위");
  g += text(212, 42, "Android", "b sm") + text(467, 42, "iOS", "b sm");
  ROWS.forEach((r, i) => {
    g += text(14, r.y + 4, r.name, "b sm", "start") + row(r.y, r.ui, s[i]);
  });
  return g + slider(pos);
};

const scene = (
  caption: string,
  at: (t: number) => { s: number[]; pos: number }
): Scene => {
  const steps = tween(12, t => {
    const { s, pos } = at(t);
    return frame(s, pos);
  });
  return { svg: steps[11], steps, caption, stepMs: SM };
};

export const viz: NetViz = {
  title: "KMP 공유 범위",
  label:
    "KMP 로 공통 로직만 공유하다가 화면 단위로 Compose Multiplatform 을 넓혀 앱 전체까지 공유하고, 공유 범위를 다시 되돌릴 수 있는 모습",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      scene(
        "로직만 Kotlin 으로 공유하고 UI 는 Android 는 Compose, iOS 는 SwiftUI 로 각자 짭니다.",
        t => ({
          s: [0, 0, 0, seg(t, 0, 0.7)],
          pos: 0,
        })
      ),
      scene("화면 하나를 골라 Compose Multiplatform 으로 공유합니다.", t => ({
        s: [seg(t, 0, 0.7), 0, 0, 1],
        pos: seg(t, 0, 0.7),
      })),
      scene("남은 화면도 넓혀 가면 앱 전체까지 공유합니다.", t => ({
        s: [1, seg(t, 0, 0.5), seg(t, 0.3, 0.8), 1],
        pos: 1 + seg(t, 0, 0.8),
      })),
      scene("공유 범위는 언제든 되돌릴 수 있습니다.", t => ({
        s: [1, 1 - seg(t, 0, 0.5), 1 - seg(t, 0.3, 0.8), 1],
        pos: 2 - seg(t, 0, 0.8),
      })),
    ];
  },
};
