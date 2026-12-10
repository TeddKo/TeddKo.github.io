import {
  rect,
  text,
  line,
  arrow,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, box, chip, type Pt } from "./smonoKit.ts";

const N = 11;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});
const bar = (
  x: number,
  y: number,
  w: number,
  f: number,
  cls = "bluebox",
  h = 22
) =>
  rect(x, y, w, h, "panel", 4) + (f > 0.01 ? rect(x, y, w * f, h, cls, 4) : "");
const MODS = ["order-api", "admin-api", "batch-worker"];

const par = tween(N, t => {
  let g =
    text(10, 56, "기본값", "b mono", "start") +
    text(10, 130, "parallel=true", "b mono", "start");
  MODS.forEach((m, i) => {
    g +=
      text(150 + i * 160 + 75, 40, m, "sm mut") +
      bar(150 + i * 160, 48, 150, clamp(t * 3 - i));
    g +=
      bar(150, 112 + i * 30, 150, clamp(t * 3), "act", 22) +
      text(310, 128 + i * 30, m, "sm mut", "start");
  });
  return g + line(150 + t * 480, 30, 150 + t * 480, 205, "wire hot");
});

const cache = tween(N, t => {
  const a = clamp(t / 0.3);
  const out1 = along(
    [
      [250, 52],
      [500, 110],
    ] as Pt[],
    clamp((t - 0.3) / 0.2)
  );
  const key = along(
    [
      [250, 148],
      [500, 130],
    ] as Pt[],
    clamp((t - 0.5) / 0.2)
  );
  const out2 = along(
    [
      [500, 130],
      [250, 148],
    ] as Pt[],
    clamp((t - 0.7) / 0.3)
  );
  const stored = t >= 0.5;
  return (
    text(10, 58, "1회차", "b", "start") +
    bar(80, 40, 170, a) +
    text(10, 154, "2회차", "b", "start") +
    bar(80, 136, 170, 0, "bluebox") +
    (t >= 1 ? rect(80, 136, 170, 22, "off", 4) : "") +
    box(470, 90, 150, 70, "빌드 캐시", stored ? "cmp" : "box") +
    (t > 0.3 && t < 0.5 ? chip(out1[0], out1[1], "출력", "bluebox") : "") +
    (t > 0.5 && t < 0.7 ? chip(key[0], key[1], "입력 해시", "act") : "") +
    (t > 0.7 && t < 1 ? chip(out2[0], out2[1], "출력", "bluebox") : "") +
    (t >= 1 ? chip(165, 147, "재사용", "bluebox") : "")
  );
});

const conf = tween(N, t => {
  const c1 = clamp(t / 0.25);
  const e1 = clamp((t - 0.25) / 0.25);
  const e2 = clamp((t - 0.55) / 0.35);
  const skip = t >= 0.55;
  return (
    text(10, 58, "1회차", "b", "start") +
    text(150, 38, "구성", "sm mut") +
    text(350, 38, "실행", "sm mut") +
    bar(80, 46, 140, c1) +
    bar(260, 46, 180, e1, "act") +
    text(10, 134, "2회차", "b", "start") +
    rect(80, 122, 140, 22, skip ? "off" : "panel", 4) +
    bar(260, 122, 180, e2, "act") +
    (skip
      ? arrow(150, 120, 258, 126, "wire hot") +
        text(330, 176, "Configuration cache entry reused.", "sm mono hot b")
      : "")
  );
});

const impl = tween(N, t => {
  const row = (y: number, label: string, passes: boolean) => {
    const p = along(
      (passes
        ? [
            [110, y + 22],
            [228, y + 22],
            [440, y + 22],
          ]
        : [
            [110, y + 22],
            [228, y + 22],
          ]) as Pt[],
      clamp(t)
    );
    const hitLib = passes ? t >= 0.36 : t >= 1;
    const hitCon = passes && t >= 1;
    return (
      chip(p[0], p[1], "변경", "act") +
      text(10, y - 8, label, "b mono", "start") +
      box(20, y, 120, 44, "내부 의존성", "cmp") +
      box(250, y, 120, 44, "라이브러리", hitLib ? "cmp" : "box") +
      box(470, y, 120, 44, "소비자", hitCon ? "cmp" : "off") +
      arrow(142, y + 22, 248, y + 22, "wire faint") +
      arrow(372, y + 22, 468, y + 22, "wire faint")
    );
  };
  return row(40, "implementation", false) + row(140, "api", true);
});

export const viz: NetViz = {
  title:
    "병렬 실행, 빌드 캐시, 구성 캐시, implementation 이 모노레포 빌드 시간을 줄인다",
  label:
    "병렬 실행으로 태스크가 동시에 차오르고, 캐시가 출력을 되돌려 주며, 구성 단계를 건너뛰고, implementation 이 재컴파일을 라이브러리에서 멈추는 과정",
  W: 680,
  H: 215,
  scenes(): Scene[] {
    return [
      sc(
        par,
        "기본값은 한 번에 태스크 하나이고, parallel=true 는 서로 독립인 하위 프로젝트의 태스크를 동시에 실행합니다."
      ),
      sc(
        cache,
        "입력이 같은 태스크는 캐시에 저장된 출력을 실행 없이 가져다 씁니다."
      ),
      sc(
        conf,
        "구성 캐시는 구성 단계 결과를 저장해 두었다가 구성에 영향을 주는 입력이 바뀌지 않으면 그 단계를 건너뜁니다."
      ),
      sc(
        impl,
        "implementation 은 소비자의 컴파일 클래스패스에 노출되지 않아 변경이 라이브러리에서 멈추고, api 는 노출되어 재컴파일이 늘어납니다."
      ),
    ];
  },
};
