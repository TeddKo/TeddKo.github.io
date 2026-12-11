import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import {
  both,
  chip,
  clamp01,
  go,
  last,
  node,
  panelBox,
  scene,
  tagBox,
} from "./gsjKit.ts";

/** Sapling 의 각 PR 이 포함하는 커밋 번호 범위. 아래 커밋을 모두 포함해 겹친다. */
export const PR_RANGE = [
  [1, 1],
  [1, 2],
  [1, 3],
];
export const BRANCHES = ["main", "a", "b", "c"];
/** Graphite 는 브랜치마다 PR 이 하나씩이다. */
export const PRS = [1, 2, 3];

const PX = [10, 345];
const PY = 28;
const PW = 325;
const PH = 240;
const YC = 108;
const GY = 150;
const BY = [186, 208, 230];
const TY = 255;
const sx = (px: number, i: number) => px + 45 + 75 * i;
const set = <V>(a: V[], i: number, v: V) => a.map((x, n) => (n === i ? v : x));
type C = [number, number, number] | null;

type S = {
  k: number[];
  lab: string[];
  gp: number[];
  gl: string[];
  bl: number[];
  br: number[];
  merged: boolean;
  tag: string;
  chip: C;
};
const s0: S = {
  k: [0, 0, 0, 0],
  lab: ["main", "1", "2", "3"],
  gp: [0, 0, 0, 0],
  gl: ["", "", "", ""],
  bl: [0, 0, 0],
  br: [0, 0, 0],
  merged: false,
  tag: "sl commit",
  chip: null,
};
const L = (i: number, side: "l" | "r") =>
  sx(PX[0], i) + (side === "l" ? -22 : 22);
const initBar = [L(1, "l"), L(1, "l"), L(1, "l")];
const sInit: S = { ...s0, bl: initBar, br: initBar };

function sapling(s: S): string {
  const px = PX[0];
  let g = panelBox(px, PY, PW, PH, "Sapling (sl)");
  for (let i = 0; i < 3; i++)
    if (s.k[i] >= 1 && s.k[i + 1] >= 1)
      g += line(sx(px, i) + 17, YC, sx(px, i + 1) - 17, YC);
  for (let i = 1; i < 4; i++) {
    if (s.gp[i] <= 0) continue;
    const y = lerp(YC, GY, s.gp[i]);
    g +=
      circle(sx(px, i), y, 17, "off") +
      text(sx(px, i), y + 4, s.gl[i], "b mut");
    if (s.gp[i] >= 1)
      g += line(sx(px, i), GY - 17, sx(px, i), YC + 17, "wire dash hot");
  }
  g += node(sx(px, 0), YC, "main", "box", 17, s.k[0]);
  for (let i = 1; i < 4; i++)
    g += node(
      sx(px, i),
      YC,
      s.lab[i],
      i === 1 && s.merged ? "box" : "cmp",
      17,
      s.k[i]
    );
  for (let i = 0; i < 3; i++) {
    const w = s.br[i] - s.bl[i];
    if (w <= 1) continue;
    g += rect(s.bl[i], BY[i] - 9, w, 18, "cmp", 4);
    if (w > 30)
      g += text(s.bl[i] + 6, BY[i] + 4, "PR " + (i + 1), "sm b hot", "start");
  }
  if (s.tag) g += tagBox(px + PW / 2, TY, 170, s.tag, "cmp");
  return g + chip(s.chip);
}

type G = {
  k: number[];
  x: number[];
  ky: number[];
  dash: boolean[];
  hot: boolean[];
  cm: boolean[];
  pr: number[];
  ring: number;
  tag: string;
  chip: C;
  dots: [number, number][];
};
const gx = (i: number) => sx(PX[1], i);
const NAMES = ["main", "a", "b", "c"];
const g0: G = {
  k: [0, 0, 0, 0],
  x: [0, 1, 2, 3].map(gx),
  ky: [0, 0, 0, 0],
  dash: [false, false, false, false],
  hot: [false, false, false, false],
  cm: [false, false, false, false],
  pr: [0, 0, 0, 0],
  ring: 0,
  tag: "gt create",
  chip: null,
  dots: [],
};

function graphite(s: G): string {
  const px = PX[1];
  let g = panelBox(px, PY, PW, PH, "Graphite (gt)");
  const chain = [0, 1, 2, 3].filter(i => s.k[i] >= 1);
  chain.forEach((b, n) => {
    if (n === 0) return;
    const a = chain[n - 1];
    const w = a === 0 ? 17 : 22;
    const cls = s.dash[b] ? "wire dash" : s.hot[b] ? "wire hot" : "wire";
    g += arrow(s.x[a] + w + 2, YC + s.ky[a], s.x[b] - 24, YC + s.ky[b], cls);
  });
  for (let i = 1; i < 4; i++) {
    if (s.pr[i] <= 0) continue;
    g +=
      line(s.x[i], YC + s.ky[i] + 17, s.x[i], BY[0] - 11, "wire faint") +
      rect(s.x[i] - 26 * s.pr[i], BY[0] - 11, 52 * s.pr[i], 22, "cmp", 5);
    if (s.pr[i] >= 1) g += text(s.x[i], BY[0] + 4, "PR " + i, "sm b hot");
  }
  if (s.ring > 0) g += circle(s.x[0], YC, s.ring, "soft");
  g += node(s.x[0], YC, "main", "box", 17, s.k[0]);
  for (let i = 1; i < 4; i++) {
    const k = s.k[i];
    if (k <= 0.02) continue;
    const y = YC + s.ky[i];
    g += rect(
      s.x[i] - 22 * k,
      y - 17 * k,
      44 * k,
      34 * k,
      s.cm[i] ? "cmp" : "soft",
      8
    );
    if (k >= 1) g += text(s.x[i], y + 5, NAMES[i], "b");
  }
  s.dots.forEach(([x, y]) => (g += circle(x, y, 6, "act")));
  if (s.tag) g += tagBox(px + PW / 2, TY, 170, s.tag, "cmp");
  return g + chip(s.chip);
}

const legend =
  circle(40, 284, 6, "cmp") +
  text(52, 288, "로컬 커밋·브랜치", "sm mut", "start") +
  circle(190, 284, 6, "box") +
  text(202, 288, "main 쪽", "sm mut", "start") +
  circle(300, 284, 6, "off") +
  text(312, 288, "교체된 옛 커밋", "sm mut", "start") +
  circle(450, 284, 6, "act") +
  text(462, 288, "이동하는 변경", "sm mut", "start");

const draw = (s: S, g: G) =>
  text(340, 16, "Sapling 과 Graphite 의 스택", "b") +
  sapling(s) +
  graphite(g) +
  legend;

/** 커밋 i 를 다시 만든다. 옛 커밋은 아래 줄로 내려가고 새 커밋이 제자리에서 자란다. */
function rewrite(s: S, i: number, label: string): S[] {
  const a = go({ ...s, gl: set(s.gl, i, s.lab[i]) }, 4, t => ({
    gp: set(s.gp, i, t),
    k: set(s.k, i, 0),
  }));
  const b = go({ ...last(a), lab: set(s.lab, i, label) }, 3, t => ({
    k: set(s.k, i, t),
  }));
  return [...a, ...b];
}

export const viz: NetViz = {
  title: "Sapling 과 Graphite: 쌓기, amend, PR 제출, 병합",
  label:
    "왼쪽 Sapling 은 중간 커밋을 amend 하면 2' 와 3' 이 새 커밋이 되고 겹치는 PR 이 ReviewStack 에서 스택으로 나뉘며 병합 뒤 2'' 와 3'' 이 X 위에 얹히고, 오른쪽 Graphite 는 gt modify 와 gt submit --stack 으로 브랜치마다 PR 을 올리고 gt sync 로 정리하는 과정",
  W: 680,
  H: 296,
  scenes(): Scene[] {
    const out: Scene[] = [];
    let s = sInit;
    let g = g0;
    const push = (caption: string, a: S[], b: G[], ms = 85) => {
      const f = both(a, b, s, g);
      out.push(
        scene(
          caption,
          f.map(([x, y]) => draw(x, y)),
          ms
        )
      );
      [s, g] = last(f);
    };
    const grow = (t: number) => [0, 1, 2, 3].map(i => clamp01(t * 4 - i));
    push(
      "main 위에 왼쪽은 커밋 1, 2, 3 이, 오른쪽은 브랜치 a, b, c 가 쌓입니다.",
      go(s, 8, t => ({ k: grow(t) })),
      go(g, 8, t => ({ k: grow(t) }))
    );

    s = { ...s, tag: "sl amend" };
    g = { ...g, tag: "gt modify" };
    const sEdit = moveAlong(
      [
        [sx(PX[0], 2) + 45, 66],
        [sx(PX[0], 2), YC - 28],
      ],
      5,
      (x, y) => ({ ...s, chip: [x, y, 6] as C })
    );
    const r2 = rewrite({ ...last(sEdit), chip: null }, 2, "2'");
    const r3 = rewrite(last(r2), 3, "3'");
    const gEdit = moveAlong(
      [
        [gx(2) + 45, 66],
        [gx(2), YC - 28],
      ],
      5,
      (x, y) => ({ ...g, chip: [x, y, 6] as C })
    );
    const gBump = go(
      { ...last(gEdit), chip: null, cm: set(g.cm, 2, true) },
      3,
      t => ({ ky: [0, 0, 0, -10 * t], dash: [false, false, false, t > 0.3] })
    );
    const gHop = moveAlong(
      [
        [gx(2) + 30, YC],
        [gx(3) - 30, YC - 10],
      ],
      4,
      (x, y) => ({ ...last(gBump), dots: [[x, y]] as [number, number][] })
    );
    const gLand = go({ ...last(gBump), dots: [] }, 2, t => ({
      ky: [0, 0, 0, -10 * (1 - t)],
    }));
    push(
      "가운데를 amend 하면 왼쪽은 2' 와 3' 이 새 커밋으로 다시 만들어지고, 오른쪽은 c 가 b 위에 다시 이어 붙습니다.",
      [...sEdit, ...r2, ...r3],
      [
        ...gEdit,
        ...gBump,
        ...gHop,
        ...gLand.map((x, n) =>
          n === gLand.length - 1
            ? {
                ...x,
                dash: [false, false, false, false],
                hot: [false, false, false, true],
                cm: [false, false, true, true],
              }
            : x
        ),
      ]
    );

    s = { ...s, tag: "sl pr submit --stack" };
    g = { ...g, tag: "gt submit --stack" };
    const bars: S[] = [];
    for (let i = 0; i < 3; i++) {
      const from = bars.length ? last(bars) : s;
      bars.push(
        ...go(from, 3, k => ({
          br: from.br.map((v, n) =>
            n === i ? lerp(L(1, "l"), L(i + 1, "r"), k) : v
          ),
        }))
      );
    }
    const up = [1, 2, 3].map(i => gx(i));
    const fly = moveAlong(
      [
        [0, YC + 30],
        [0, BY[0] - 22],
      ],
      5,
      (_x, y) => ({ ...g, dots: up.map(x => [x, y] as [number, number]) })
    );
    const gPr = go({ ...last(fly), dots: [] }, 3, t => ({ pr: [0, t, t, t] }));
    push(
      "한 번에 올리면 왼쪽은 아래 커밋을 모두 포함해 겹치는 PR 1, 2, 3 이, 오른쪽은 브랜치마다 PR 하나씩 생깁니다.",
      bars,
      [...fly, ...gPr]
    );

    push(
      "왼쪽의 겹치던 PR 은 ReviewStack 에서 스택으로 나뉘어 보입니다.",
      go({ ...s, tag: "ReviewStack" }, 4, t => ({
        bl: [s.bl[0], lerp(s.bl[1], L(2, "l"), t), lerp(s.bl[2], L(3, "l"), t)],
      })),
      []
    );

    s = { ...s, tag: "서버에서 병합" };
    g = { ...g, tag: "gt sync" };
    const dot = moveAlong(
      [
        [sx(PX[0], 1), BY[0] - 14],
        [sx(PX[0], 1), YC + 26],
      ],
      4,
      (x, y) => ({ ...s, chip: [x, y, 6] as C })
    );
    const lands = go({ ...last(dot), chip: null }, 3, t => ({
      gp: [0, t, 0, 0],
      gl: ["", "1", "", ""],
      lab: ["main", "X", "2'", "3'"],
      k: [1, t, 1, 1],
      merged: true,
    }));
    const sr2 = rewrite(last(lands), 2, "2''");
    const sr3 = rewrite(last(sr2), 3, "3''");
    const shrink = go(last(sr3), 3, t => ({
      br: [lerp(s.br[0], s.bl[0], t), s.br[1], s.br[2]],
    }));
    const gdot = moveAlong(
      [
        [gx(1) - 26, BY[0] - 14],
        [gx(0), BY[0] - 14],
        [gx(0), YC + 26],
      ],
      6,
      (x, y) => ({ ...g, chip: [x, y, 6] as C })
    );
    const gRing = go({ ...last(gdot), chip: null, pr: [0, 0, 1, 1] }, 3, t => ({
      ring: lerp(17, 28, t),
    }));
    const gGone = go({ ...last(gRing), ring: 0 }, 3, t => ({
      k: [1, 1 - t, 1, 1],
    }));
    const gSlide = go(last(gGone), 6, t => ({
      x: [gx(0), gx(1), lerp(gx(2), gx(1), t), lerp(gx(3), gx(2), t)],
    }));
    push(
      "1 이 main 에 병합되면 왼쪽은 1 이 X 가 되고 2'' 와 3'' 이 새 커밋으로 X 위에 얹히며, 오른쪽은 gt sync 가 a 를 정리하고 b, c 를 main 위로 옮깁니다.",
      [...dot, ...lands, ...sr2, ...sr3, ...shrink],
      [...gdot, ...gRing, ...gGone, ...gSlide]
    );
    return out;
  },
};
