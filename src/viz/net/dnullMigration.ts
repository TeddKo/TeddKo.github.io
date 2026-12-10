import {
  arrow,
  line,
  lerp,
  rect,
  text,
  moveAlong,
  type NetViz,
} from "./svg.ts";
import { hold, nul, pill, scene, tagPill, type Pt } from "./dnullKit.ts";

/** SDK 제약의 minor 버전(2.x)이 12 이상이면 null safety 코드로 취급한다. */
export const isNullSafe = (minor: number) => minor >= 12;

const APP: Pt = [110, 115];
const B: Pt = [340, 115];
const C: Pt = [570, 115];

const pkg = (p: Pt, label: string, safe: boolean) =>
  rect(p[0] - 62, p[1] - 28, 124, 56, safe ? "bluebox" : "off", 8) +
  text(p[0], p[1] - 4, label, safe ? "b inv" : "b") +
  text(
    p[0],
    p[1] + 14,
    safe ? "null safety" : "이전 문법",
    safe ? "sm inv" : "sm mut"
  );

export const viz: NetViz = {
  title: "패키지 단위로 켜지는 null safety",
  label:
    "SDK 제약이 2.12 이상인 패키지가 null safety 로 바뀌고 의존 그래프 아래쪽부터 이전되는 흐름",
  W: 680,
  H: 215,
  scenes() {
    const G0 = 70;
    const G1 = 330;
    const TICK = (G0 + G1) / 2;
    const gauge = (m: number) => {
      const x = lerp(G0, G1, (m - 10) / 4);
      return (
        line(G0, 110, G1, 110, "wire") +
        line(TICK, 98, TICK, 122, "wire dash") +
        text(TICK, 142, "2.12", "sm b") +
        text(G0, 142, "2.10", "sm mut") +
        text(G1, 142, "2.14", "sm mut") +
        arrow(G1 + 20, 110, 440, 110, "wire") +
        pkg([520, 110], "패키지", isNullSafe(Math.floor(m))) +
        pill(x, 82, "2." + Math.floor(m), "act")
      );
    };
    const s1 = [10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14].map(gauge);
    s1.push(...hold(2, s1[s1.length - 1]));

    const dep = (a: Pt, b: Pt) =>
      arrow(a[0] + 64, a[1], b[0] - 64, b[1], "wire");
    const chain = (safe: boolean[], extra = "") =>
      text(340, 24, "화살표: 의존 방향", "sm mut") +
      tagPill(610, 24, "Dart 2.x") +
      pkg(APP, "app", safe[0]) +
      pkg(B, "패키지 B", safe[1]) +
      pkg(C, "패키지 C", safe[2]) +
      dep(APP, B) +
      dep(B, C) +
      extra;

    const badge = (p: Pt, ok: boolean) =>
      tagPill(p[0], 170, "sound", ok ? "bluebox" : "off");
    const mixed = (ok: boolean[], extra = "") =>
      chain([true, true, false], badge(APP, ok[0]) + badge(B, ok[1]) + extra);
    const s2 = [
      mixed([true, true]),
      ...moveAlong(
        [
          [C[0], 70],
          [B[0], 70],
        ],
        4,
        (x, y) => mixed([true, true], nul(x, y))
      ),
      mixed([true, false], nul(B[0], 70)),
      ...moveAlong(
        [
          [B[0], 70],
          [APP[0], 70],
        ],
        4,
        (x, y) => mixed([true, false], nul(x, y))
      ),
      ...hold(2, mixed([false, false], nul(APP[0], 70))),
    ];

    const mig = (safe: boolean[], at: Pt | null) =>
      chain(safe, at ? pill(at[0], 70, "이전", "act") : "");
    const s3 = [
      mig([false, false, false], [C[0], 70]),
      mig([false, false, true], [C[0], 70]),
      ...moveAlong(
        [
          [C[0], 70],
          [B[0], 70],
        ],
        3,
        (x, y) => mig([false, false, true], [x, y])
      ),
      mig([false, true, true], [B[0], 70]),
      ...moveAlong(
        [
          [B[0], 70],
          [APP[0], 70],
        ],
        3,
        (x, y) => mig([false, true, true], [x, y])
      ),
      ...hold(2, mig([true, true, true], null)),
    ];

    const OLDP: Pt = [570, 115];
    const d4 = (safe: boolean, extra = "", hot = false) =>
      tagPill(610, 24, "Dart 3") +
      pkg(APP, "app", true) +
      pkg(OLDP, "의존 패키지", safe) +
      arrow(APP[0] + 64, 115, OLDP[0] - 64, 115, "wire") +
      (hot ? text(430, 100, "X", "h mut") : "") +
      extra;
    const s4 = [
      ...moveAlong(
        [
          [APP[0] + 80, 115],
          [OLDP[0] - 100, 115],
        ],
        4,
        (x, y) => d4(false, pill(x, y, "의존", "act"))
      ),
      ...hold(2, d4(false, pill(OLDP[0] - 100, 115, "의존", "act"), true)),
      d4(true, pill(OLDP[0] - 100, 115, "의존", "act")),
      ...moveAlong(
        [
          [OLDP[0] - 100, 115],
          [OLDP[0] - 70, 115],
        ],
        2,
        (x, y) => d4(true, pill(x, y, "의존", "act"))
      ),
      ...hold(2, d4(true)),
    ];

    return [
      scene(
        s1,
        "SDK 제약 눈금이 2.12 를 지나면 패키지가 null safety 로 바뀝니다.",
        130
      ),
      scene(
        s2,
        "이전 문법 패키지가 끼면 sound 보장이 전체에 걸리지 않았습니다.",
        130
      ),
      scene(
        s3,
        "다른 패키지에 의존하지 않는 C 부터 이전해야 B 와 app 이 이전될 수 있었습니다.",
        130
      ),
      scene(
        s4,
        "Dart 3 에서는 이전 문법 패키지를 쓰려면 null safety 로 이전된 버전이 있어야 합니다.",
        130
      ),
    ];
  },
};
