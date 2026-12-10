import { arrow, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { along, box, chip, stag, type Pt } from "./smonoKit.ts";

const ROOT = [
  "settings.gradle.kts",
  "gradle/libs.versions.toml",
  "build-logic/",
  ".github/CODEOWNERS",
];
const APPS = ["admin-api", "order-api", "batch-worker"];
const LIBS = ["test-support", "common-web", "domain-core"];
const MX = [230, 380, 530];
const AY = 62;
const LY = 190;
const BW = 130;
const BH = 62;
const cx = (c: number) => MX[c] + BW / 2;
const ry = (i: number) => 50 + i * 52;
const LANE_APP = 142;
const LANE_LIB = 164;

type St = {
  lit: boolean[];
  off: boolean;
  rootHot: number[];
  wires: string;
  main: number[];
  test: number[];
  chips: string;
};

const bar = (x: number, y: number, label: string, f: number, cls: string) =>
  text(x + 8, y + 7, label, "sm mut mono", "start") +
  rect(x + 40, y, 80, 8, "panel", 3) +
  (f > 0.01 ? rect(x + 40, y, 80 * f, 8, cls, 3) : "");

function draw(s: St): string {
  let g =
    text(10, 34, "루트", "h", "start") +
    text(230, 52, "apps/", "h", "start") +
    text(230, 182, "libs/", "h", "start");
  ROOT.forEach(
    (r, i) =>
      (g += box(
        10,
        ry(i),
        190,
        40,
        r,
        s.rootHot.includes(i) ? "cmp" : "box",
        "",
        "mono b"
      ))
  );
  g += s.wires;
  APPS.forEach((a, c) => {
    const k = s.lit[c] ? "cmp" : s.off ? "off" : "box";
    g +=
      rect(MX[c], AY, BW, BH, k, 6) +
      text(MX[c] + BW / 2, AY + 20, a, "b" + (k === "cmp" ? " hot" : ""));
    g +=
      bar(MX[c], AY + 32, "main", s.main[c], "bluebox") +
      bar(MX[c], AY + 46, "test", s.test[c], "act");
  });
  LIBS.forEach(
    (l, c) =>
      (g += box(
        MX[c],
        LY,
        BW,
        44,
        l,
        s.off ? (s.lit[3 + c] ? "cmp" : "off") : s.lit[3 + c] ? "cmp" : "box"
      ))
  );
  return (
    s.chips +
    g +
    (s.wires ? text(660, 262, "화살표 = 의존", "sm mut", "end") : "")
  );
}

const base = (): St => ({
  lit: Array(6).fill(false),
  off: false,
  rootHot: [],
  wires: "",
  main: [0, 0, 0],
  test: [0, 0, 0],
  chips: "",
});

const wire = (a: number, b: number, cls: string) =>
  arrow(cx(a), AY + BH + 2, cx(b), LY - 2, cls);
const SOLID = [
  wire(1, 1, "wire hot"),
  wire(1, 2, "wire hot"),
  wire(2, 2, "wire hot"),
].join("");
const DASH = wire(1, 0, "wire dash blue");

const N = 9;

export const viz: NetViz = {
  title:
    "서버 세 개와 라이브러리 세 개를 한 저장소의 멀티 프로젝트 빌드로 묶는다",
  label:
    "include() 로 모듈 여섯 개를 묶고, project() 의존으로 클래스패스가 채워지며, build-logic 의 plugin ID 가 order-api 에 적용되는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const scenes: Scene[] = [];

    const inc = tween(N, t => {
      const s = base();
      s.off = true;
      s.rootHot = [0];
      s.lit = s.lit.map(() => t >= 1);
      s.chips = [...APPS.map((_, c) => [c, 0]), ...LIBS.map((_, c) => [c, 1])]
        .map(([c, row], k) => {
          const lane = row ? LANE_LIB : LANE_APP;
          const pts: Pt[] = [
            [202, ry(0) + 20],
            [216, ry(0) + 20],
            [216, lane],
            [cx(c), lane],
            [cx(c), row ? LY - 2 : AY + BH + 2],
          ];
          const [x, y] = along(pts, stag(t, k, 6, 0.1));
          return t >= 1 ? "" : chip(x, y, "include");
        })
        .join("");
      return draw(s);
    });
    scenes.push({
      svg: inc[N - 1],
      steps: inc,
      caption:
        "settings.gradle.kts 의 include() 가 하위 프로젝트 여섯 개를 한 빌드로 묶습니다.",
    });

    const dep = tween(N, t => {
      const s = base();
      s.wires = SOLID;
      const go = Math.max(0, (t - 0.25) / 0.75);
      s.lit[4] = s.lit[5] = t < 1;
      s.main = [0, (2 / 3) * go, (1 / 3) * go];
      s.chips =
        go > 0 && go < 1
          ? [
              [1, 1],
              [1, 2],
              [2, 2],
            ]
              .map(([a, b], i) => {
                const [x, y] = along(
                  [
                    [cx(b), LY - 2],
                    [cx(a), AY + BH + 2],
                  ],
                  stag(go, i, 3, 0.15)
                );
                return chip(x, y, "class");
              })
              .join("")
          : "";
      return draw(s);
    });
    scenes.push({
      svg: dep[N - 1],
      steps: dep,
      caption:
        "의존 대상 프로젝트가 먼저 빌드되고, 컴파일된 클래스와 전이 의존성이 소비자의 클래스패스로 들어갑니다.",
    });

    const tst = tween(N - 1, t => {
      const s = base();
      s.wires = SOLID + DASH;
      s.main = [0, 2 / 3, 1 / 3];
      s.test = [0, t / 3, 0];
      s.lit[3] = t < 1;
      const [x, y] = along(
        [
          [cx(0), LY - 2],
          [cx(1), AY + BH + 2],
        ],
        t
      );
      s.chips = t < 1 ? chip(x, y, "class", "act") : "";
      return draw(s);
    });
    scenes.push({
      svg: tst[tst.length - 1],
      steps: tst,
      caption: "점선은 testImplementation 으로 선언한 test-support 의존입니다.",
    });

    const plug = tween(N, t => {
      const s = base();
      s.wires =
        SOLID.replace(/wire hot/g, "wire faint") +
        DASH.replace(/wire dash blue/g, "wire dash faint");
      s.main = [0, 2 / 3, 1 / 3];
      s.test = [0, 1 / 3, 0];
      s.rootHot = [2];
      s.lit = [false, t >= 1, false, false, false, false];
      const [x, y] = along(
        [
          [202, ry(2) + 20],
          [216, ry(2) + 20],
          [216, LANE_APP],
          [cx(1), LANE_APP],
          [cx(1), AY + BH + 2],
        ],
        t
      );
      s.chips = t >= 1 ? "" : chip(x, y, "plugin ID", "act");
      return draw(s);
    });
    scenes.push({
      svg: plug[N - 1],
      steps: plug,
      caption:
        "예시로 order-api 는 build-logic 의 plugin ID 한 줄로 설정을 가져다 씁니다.",
    });

    return scenes.map(s => ({ ...s, stepMs: 120 }));
  },
};
