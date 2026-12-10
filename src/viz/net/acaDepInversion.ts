import {
  arrow,
  circle,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
const PW = 325;
const PY = 28;
const PH = 262;
const PX = [10, 345];
const CHIP_H = 28;
const UC: Pt = [36, 128];
const LOW_L: Pt = [36, 222];
const LOW_R: Pt = [190, 222];
const HIGH_R: Pt = [190, 128];

/** 의존: [시작, 끝] 에서 시작 요소가 끝 요소를 필요로 한다. */
export const DEPS: [string, string][] = [
  ["UseCase", "Repository"],
  ["RepositoryImpl", "Repository"],
];
export const GOOGLE_LAYER: Record<string, string> = {
  UseCase: "domain",
  Repository: "data",
};
export const CLEAN_LAYER: Record<string, string> = {
  UseCase: "domain",
  Repository: "domain",
  RepositoryImpl: "data",
};

/** 레이어를 넘는 의존만 "시작레이어>끝레이어" 로 모은다. */
export const crossing = (layer: Record<string, string>) =>
  DEPS.filter(([a, b]) => layer[a] && layer[b])
    .map(([a, b]) => layer[a] + ">" + layer[b])
    .filter(x => x.split(">")[0] !== x.split(">")[1]);

type P = {
  name: string;
  show?: boolean;
  core?: boolean;
  iface: Pt;
  impl: boolean;
  arrows: boolean;
  dot?: [number, number, string];
};

const chip = (px: number, p: Pt, w: number, label: string, cls = "box") =>
  rect(px + p[0], p[1], w, CHIP_H, cls, 6) +
  text(
    px + p[0] + w / 2,
    p[1] + 18,
    label,
    "b" + (cls === "cmp" ? " hot" : "")
  );

function panel(px: number, title: string, s: P): string {
  const [ix, iy] = s.iface;
  const inDomain = iy < 200;
  let g =
    rect(px, PY, PW, PH, "panel", 8) +
    text(px + PW / 2, PY + 20, title, "h") +
    rect(px + 20, 100, 285, 70, "soft", 6) +
    text(px + 30, 114, "도메인", "sm mut", "start") +
    rect(px + 20, 190, 285, 76, s.core ? "cmp" : "soft", 6) +
    text(px + 30, 204, "데이터", "sm mut", "start") +
    (s.core ? text(px + 295, 204, "core:data", "sm hot b", "end") : "");
  if (s.show === false) return g;
  g +=
    rect(px + 110, 52, 105, 30, "box", 6) +
    text(px + 162, 71, "UI", "b") +
    arrow(px + 162, 82, px + 86, 120, "wire faint");
  g += chip(px, UC, 96, "UseCase");
  if (s.impl) g += chip(px, LOW_R, 112, "RepositoryImpl");
  g += chip(
    px,
    s.iface,
    s.name.length > 10 ? 116 : 100,
    s.name,
    inDomain ? "cmp" : "box"
  );
  if (s.arrows) {
    g += inDomain
      ? arrow(px + 133, 142, px + ix - 1, 142, "wire")
      : arrow(px + 86, 157, px + 86, 221, "wire");
    if (s.impl)
      g += inDomain
        ? arrow(px + 246, 221, px + 246, 157, "wire hot")
        : arrow(px + 189, 236, px + 138, 236, "wire blue");
  }
  if (s.dot) g += circle(px + s.dot[0], s.dot[1], 6, s.dot[2]);
  return g;
}

const A0: P = { name: "Repository", iface: LOW_L, impl: false, arrows: true };
const GA: P = { ...A0, name: "NewsRepository" };
const BLANK: P = { ...A0, show: false };
const draw = (a: P, b: P) =>
  panel(PX[0], "구글 가이드 예제", a) + panel(PX[1], "Clean Architecture", b);

const sc = (caption: string, st: [P, P][]): Scene => {
  const steps = st.map(([a, b]) => draw(a, b));
  return { svg: steps[steps.length - 1], steps, stepMs: 60, caption };
};
const dots = (a: Pt, b: Pt, n: number, cls: string) =>
  moveAlong([a, b], n, (x, y) => [x, y, cls] as [number, number, string]);
const lerp2 = (a: Pt, b: Pt, t: number): Pt => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

export const viz: NetViz = {
  title: "Repository 인터페이스가 놓이는 자리",
  label:
    "구글 가이드 예제와 Clean Architecture 에서 UseCase 와 Repository 의 의존 화살표가 향하는 방향",
  W: 680,
  H: 304,
  scenes(): Scene[] {
    const s1 = dots([86, 157], [86, 221], 18, "bluebox").map(
      dt => [{ ...GA, dot: dt }, BLANK] as [P, P]
    );
    const s2 = moveAlong(
      [
        [152, 236],
        [250, 236],
      ],
      14,
      (x, y) => [x, y] as Pt
    ).map(
      (p, k) =>
        [
          {
            ...GA,
            core: k > 9,
            dot: [p[0], p[1], "bluebox"] as [number, number, string],
          },
          BLANK,
        ] as [P, P]
    );
    const s3 = [
      ...tween(4, () => [{ ...GA, core: true }, A0] as [P, P]),
      ...tween(
        18,
        t =>
          [
            { ...GA, core: true },
            {
              ...A0,
              iface: lerp2(LOW_L, HIGH_R, t),
              impl: true,
              arrows: t === 1,
            },
          ] as [P, P]
      ),
    ];
    const fin: [P, P] = [
      { ...GA, core: true },
      { ...A0, iface: HIGH_R, impl: true, arrows: true },
    ];
    const down = dots([86, 157], [86, 221], 16, "bluebox");
    const up = dots([246, 221], [246, 157], 16, "act");
    const s4 = [
      ...down.map(
        (dt, k) =>
          [
            { ...GA, core: true, dot: dt },
            { ...fin[1], dot: up[k] },
          ] as [P, P]
      ),
      ...tween(3, () => fin as [P, P]),
    ];
    return [
      sc(
        "구글 가이드 예제에서 UseCase 는 데이터 레이어의 구체 클래스 NewsRepository 를 그대로 받습니다.",
        s1
      ),
      sc(
        "가이드는 인터페이스 위치를 규정하지 않고, 예제는 데이터 레이어의 구체 클래스를 그대로 씁니다.",
        s2
      ),
      sc(
        "Clean 은 Repository 인터페이스를 도메인으로 올리고 구현은 데이터 레이어에 남깁니다.",
        s3
      ),
      sc(
        "구글 예제의 화살표는 데이터로 내려가고, Clean 의 구현체 화살표는 도메인을 향합니다.",
        s4
      ),
    ];
  },
};
