import { arrow, circle, rect, text, lerp, type NetViz } from "./svg.ts";
import {
  Board,
  laneLabel,
  sceneOf,
  token,
  type P,
  type Parts,
} from "./gflCommon.ts";

const Y = { main: 40, hotfix: 90, release: 140, develop: 190, feature: 240 };
type Lane = keyof typeof Y;
const X0 = 128;
const X1 = 668;
const H = 6;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

type Def = {
  lane: Lane;
  name: string;
  sub: string;
  x0: number;
  x1: number;
  from: Lane;
  to: Lane[];
  /** 갈라지는 화살표. 부모 줄 가장자리에서 막대 가장자리로. */
  out: [P, P];
  /** 돌아오는 화살표. 막대 가장자리에서 대상 줄 가장자리로. */
  back: [P, P][];
};

/** a 줄의 가장자리 좌표에서 b 줄 가장자리 좌표로 가는 두 점. */
const hop = (a: Lane, xa: number, b: Lane, xb: number): [P, P] =>
  Y[b] < Y[a]
    ? [
        [xa, Y[a] - H],
        [xb, Y[b] + H],
      ]
    : [
        [xa, Y[a] + H],
        [xb, Y[b] - H],
      ];

const FEATURE: Def = {
  lane: "feature",
  name: "feature/login",
  sub: "기능 하나",
  x0: 198,
  x1: 330,
  from: "develop",
  to: ["develop"],
  out: hop("develop", 178, "feature", 198),
  back: [hop("feature", 330, "develop", 352)],
};
const RELEASE: Def = {
  lane: "release",
  name: "release/1.0",
  sub: "출시 준비",
  x0: 378,
  x1: 450,
  from: "develop",
  to: ["main", "develop"],
  out: hop("develop", 355, "release", 378),
  back: [hop("release", 447, "main", 500), hop("release", 447, "develop", 500)],
};
const HOTFIX: Def = {
  lane: "hotfix",
  name: "hotfix/1.0.1",
  sub: "긴급 수정",
  x0: 568,
  x1: 616,
  from: "main",
  to: ["main", "develop"],
  out: hop("main", 545, "hotfix", 568),
  back: [hop("hotfix", 612, "main", 640), hop("hotfix", 612, "develop", 650)],
};

/** 각 브랜치가 갈라지는 줄과 돌아오는 줄. */
export const ROUTES = Object.fromEntries(
  [FEATURE, RELEASE, HOTFIX].map(d => [d.name, { from: d.from, to: d.to }])
);

const OUT = 5;
const GROW = 8;
const BACK = 5;
const GONE = 5;
const TOTAL = OUT + GROW + BACK + GONE;

const part = (a: P, b: P, f: number): P => [
  lerp(a[0], b[0], f),
  lerp(a[1], b[1], f),
];
const seg = (e: [P, P], f: number, cls: string) => {
  if (f <= 0) return "";
  const q = part(e[0], e[1], f);
  return arrow(e[0][0], e[0][1], q[0], q[1], cls);
};
const dot = (e: [P, P], f: number) => {
  if (f <= 0 || f >= 1) return "";
  return token(...part(e[0], e[1], f));
};

/** t 프레임째의 한 브랜치: 갈라지는 화살표, 막대가 자람, 돌아오는 화살표, 막대가 사라짐. */
function life(d: Def, t: number): Parts {
  const fOut = clamp(t / OUT);
  const fGrow = clamp((t - OUT) / GROW);
  const fBack = clamp((t - OUT - GROW) / BACK);
  const fGone = clamp((t - OUT - GROW - BACK) / GONE);
  const cls = fGone > 0 ? "wire" : "wire blue";
  const a = d.x0 + (d.x1 - d.x0) * fGone;
  const b = d.x0 + (d.x1 - d.x0) * fGrow;
  const y = Y[d.lane];
  return {
    nodes: b - a > 0.5 ? rect(a, y - H, b - a, 2 * H, "bluebox", 3) : "",
    chips:
      seg(d.out, fOut, cls) +
      d.back.map(e => seg(e, fBack, cls)).join("") +
      dot(d.out, fOut) +
      d.back.map(e => dot(e, fBack)).join(""),
  };
}

const legend = () =>
  rect(128, 278, 24, 12, "box", 3) +
  text(158, 288, "오래 사는 브랜치", "sm mut", "start") +
  rect(290, 278, 24, 12, "bluebox", 3) +
  text(320, 288, "잠깐 쓰는 브랜치", "sm mut", "start") +
  circle(452, 284, 5, "act") +
  text(462, 288, "브랜치가 오가는 방향", "sm mut", "start");

export const viz: NetViz = {
  title: "브랜치 다섯 종류가 오가는 길",
  label:
    "main, develop 은 계속 이어지고 feature, release, hotfix 는 갈라졌다가 develop, main 으로 합쳐지며 사라지는 과정",
  W: 680,
  H: 300,
  scenes() {
    const b = new Board(legend());
    const out = [];
    b.set("lab-main", { chips: laneLabel(Y.main, "main", "production-ready") });
    b.set("lab-develop", {
      chips: laneLabel(Y.develop, "develop", "다음 릴리스 변경"),
    });
    const s = b.play(15, p => ({
      "l-main": {
        nodes: rect(X0, Y.main - H, (X1 - X0) * p, 2 * H, "box", 3),
      },
      "l-develop": {
        nodes: rect(X0, Y.develop - H, (X1 - X0) * p, 2 * H, "box", 3),
      },
      tok:
        p < 1
          ? {
              chips:
                token(lerp(X0, X1, p), Y.main) +
                token(lerp(X0, X1, p), Y.develop),
            }
          : null,
    }));
    out.push(sceneOf("오래 사는 브랜치는 main 과 develop 두 줄입니다.", s));

    for (const [d, cap] of [
      [
        FEATURE,
        "feature 는 develop 에서 갈라져 나갔다가 develop 으로 돌아오며 사라집니다.",
      ],
      [
        RELEASE,
        "release 는 develop 에서 갈라져 main 과 develop 으로 돌아오며 사라집니다.",
      ],
      [
        HOTFIX,
        "hotfix 는 main 에서 갈라져 main 과 develop 으로 돌아오며 사라집니다.",
      ],
    ] as [Def, string][]) {
      const f = b.play(TOTAL, (_p, i) => ({
        ["lab-" + d.name]: {
          chips:
            i < OUT + GROW + BACK + 1
              ? laneLabel(Y[d.lane], d.name, d.sub)
              : laneLabel(Y[d.lane], d.name, "", "sm mut"),
        },
        ["r-" + d.name]: life(d, i),
      }));
      out.push(sceneOf(cap, f));
    }
    out.forEach(x => (x.stepMs = 60));
    return out;
  },
};
