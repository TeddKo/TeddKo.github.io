import {
  circle,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
const Y = [95, 205];
const ZX = 20;
const ZW = 120;
const DX = 400;
const DW = 150;
const WALL = 340;
const HALF = 30;
const DY = { android: -20, kotlinx: 0 };

/** 경계에서 의존이 domain 에 닿는지. 문서 규칙은 모두 통과하고 순수 Kotlin 모듈은 Android 만 막는다. */
export const REACHES = {
  doc: { android: true, kotlinx: true },
  pure: { android: false, kotlinx: true },
};

type St = {
  head: string;
  wall?: number;
  dirty?: boolean;
  fail?: boolean;
  flow?: boolean;
  dots?: [Pt, string][];
};

const draw = (s: St) => {
  let g = text(16, 24, s.head, "h", "start");
  [0, 1].forEach(l => {
    const y = Y[l];
    const dirty = l === 0 && s.dirty;
    g +=
      text(
        16,
        y - 48,
        l ? "순수 Kotlin 모듈" : "문서에 적은 규칙",
        "sm b",
        "start"
      ) +
      rect(ZX, y - 30, ZW, 60, "box", 6) +
      text(ZX + ZW / 2, y - 12, "Android SDK", "sm b") +
      rect(DX, y - 30, DW, 60, dirty ? "cmp" : "box", 6) +
      text(DX + DW / 2, y - 12, "domain", "b" + (dirty ? " hot" : "")) +
      (s.flow
        ? rect(DX + 45, y - 2, 60, 24, "bluebox", 5) +
          text(DX + 75, y + 14, "Flow", "b inv")
        : "");
    if (l === 0)
      g +=
        rect(WALL - 22, y - 24, 44, 48, "off", 3) +
        text(WALL, y + 21, "규칙", "sm mut");
    else {
      const h = Math.round(HALF * (s.wall ?? 0));
      g +=
        rect(WALL - 8, y - 38, 16, h, "act", 2) +
        rect(WALL - 8, y + 38 - h, 16, h, "act", 2);
    }
  });
  g +=
    circle(30, 252, 6, "act") +
    text(42, 256, "Android 의존", "sm mut", "start");
  g +=
    circle(150, 252, 6, "bluebox") +
    text(162, 256, "kotlinx-coroutines", "sm mut", "start");
  if (s.fail) g += text(WALL, Y[1] - 46, "컴파일 실패", "sm hot b");
  (s.dots ?? []).forEach(([p, cls]) => (g += circle(p[0], p[1], 6, cls)));
  return g;
};

const sc = (caption: string, st: St[]): Scene => {
  const steps = st.map(draw);
  return { svg: steps[steps.length - 1], steps, stepMs: 60, caption };
};
const fly = (l: number, kind: keyof typeof DY, x1: number, n: number) =>
  moveAlong(
    [
      [ZX + ZW + 8, Y[l] + DY[kind]],
      [x1, Y[l] + DY[kind]],
    ],
    n,
    (x, y) => [x, y] as Pt
  );
const A = "act";
const K = "bluebox";

export const viz: NetViz = {
  title: "규칙을 문서로 둘 때와 모듈로 막을 때",
  label:
    "domain 에 Android 의존이 들어오려 할 때 문서 규칙은 통과시키고 순수 Kotlin 모듈은 컴파일 단계에서 막는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const inD = DX + 10;
    const wallHit = WALL - 16;
    const s1 = tween(12, t => ({ head: "경계", wall: t }) as St);
    const a0 = fly(0, "android", inD, 18);
    const s2: St[] = [
      ...a0.map(p => ({ head: "문서 규칙", wall: 1, dots: [[p, A]] }) as St),
      ...tween(3, () => ({ head: "문서 규칙", wall: 1, dirty: true }) as St),
    ];
    const out = fly(1, "android", wallHit, 10);
    const s3: St[] = [
      ...out.map(
        p =>
          ({
            head: "순수 Kotlin 모듈",
            wall: 1,
            dirty: true,
            dots: [[p, A]],
          }) as St
      ),
      ...tween(
        4,
        () =>
          ({
            head: "순수 Kotlin 모듈",
            wall: 1,
            dirty: true,
            fail: true,
            dots: [[out[out.length - 1], A]],
          }) as St
      ),
      ...[...out]
        .reverse()
        .slice(1)
        .map(
          p =>
            ({
              head: "순수 Kotlin 모듈",
              wall: 1,
              dirty: true,
              fail: true,
              dots: [[p, A]],
            }) as St
        ),
    ];
    const k0 = fly(0, "kotlinx", inD, 18);
    const k1 = fly(1, "kotlinx", inD, 18);
    const s4: St[] = [
      ...k0.map(
        (p, i) =>
          ({
            head: "kotlinx-coroutines",
            wall: 1,
            dirty: true,
            dots: [
              [p, K],
              [k1[i], K],
            ],
          }) as St
      ),
      ...tween(
        3,
        () =>
          ({
            head: "kotlinx-coroutines",
            wall: 1,
            dirty: true,
            flow: true,
          }) as St
      ),
    ];
    return [
      sc(
        "문서에 적은 규칙은 종이 한 장이고, 순수 Kotlin 모듈은 경계에 벽을 세웁니다.",
        s1
      ),
      sc(
        "문서에만 적어 둔 규칙은 Android 의존 import 가 들어와도 막지 못합니다.",
        s2
      ),
      sc(
        "domain 이 순수 Kotlin 모듈이면 같은 Android 의존은 컴파일 단계에서 막힙니다.",
        s3
      ),
      sc(
        "순수 Kotlin 라이브러리인 kotlinx-coroutines 의 Flow 는 domain 모듈에서 써도 통과합니다.",
        s4
      ),
    ];
  },
};
