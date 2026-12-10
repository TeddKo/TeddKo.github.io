import { circle, line, moveAlong, rect, text, type NetViz } from "./svg.ts";
import { hold, node, poly, sc, type Pt, type St } from "./crsKit.ts";

const PW = 325;
const PH = 240;
const PY = 30;
const PX = [10, 345];
const NAMES = ["CounterScreen", "Header", "Button", "content 람다"];
const READER = [0, 3];

type PS = {
  nodes: St[];
  tags: string[];
  val: number;
  chip: St;
  read: boolean;
  dot: Pt | null;
  sq: number;
  name: boolean;
};

const IDLE: St[] = ["idle", "idle", "idle", "idle"];
const NOTAG = ["", "", "", ""];
const ps = (o: Partial<PS> = {}): PS => ({
  nodes: [...IDLE],
  tags: NOTAG,
  val: 0,
  chip: "idle",
  read: false,
  dot: null,
  sq: 0,
  name: false,
  ...o,
});

/** 패널 안 노드 중심 좌표. */
const cen = (px: number): Pt[] => [
  [px + 175, PY + 56],
  [px + 120, PY + 120],
  [px + 232, PY + 120],
  [px + 232, PY + 184],
];

/** 칩에서 읽는 노드까지의 읽기 경로. */
const readPath = (i: number): Pt[] => {
  const px = PX[i];
  return i === 0
    ? [
        [px + 40, PY + 166],
        [px + 40, PY + 56],
        [px + 120, PY + 56],
      ]
    : [
        [px + 70, PY + 184],
        [px + 190, PY + 184],
      ];
};

/** 실행 수와 건너뛴 수. 왼쪽은 본문에서 읽고, 오른쪽은 content 람다에서 읽는다. */
export const FINAL: St[][] = [
  ["run", "skip", "skip", "run"],
  ["idle", "idle", "idle", "run"],
];
export const donutCounts = () =>
  FINAL.map(f => ({
    ran: f.filter(s => s === "run").length,
    skipped: f.filter(s => s === "skip").length,
    notCalled: f.filter(s => s === "idle").length,
  }));

const SUMMARY = ["실행 2 · 건너뜀 2", "실행 1 · 호출 안 됨 3"];

function panel(i: number, s: PS): string {
  const px = PX[i];
  let g =
    rect(px, PY, PW, PH, "panel", 8) +
    text(
      px + PW / 2,
      PY + 20,
      i ? "content 람다에서 읽기" : "CounterScreen 본문에서 읽기",
      "h"
    );
  if (s.name && i)
    g += text(px + PW - 12, PY + 20, "donut-hole", "sm b hot", "end");
  g +=
    line(px + 175, PY + 76, px + 120, PY + 100, "wire faint") +
    line(px + 175, PY + 76, px + 232, PY + 100, "wire faint") +
    line(px + 232, PY + 140, px + 232, PY + 164, "wire faint");
  if (s.read) g += poly(readPath(i), "wire hot dash");
  const p = [
    [px + 120, PY + 36, 110],
    [px + 78, PY + 100, 84],
    [px + 190, PY + 100, 84],
    [px + 190, PY + 164, 84],
  ];
  p.forEach(([x, y, w], k) => {
    g += node(x, y, w, 40, NAMES[k], s.nodes[k], s.tags[k]);
  });
  g +=
    rect(px + 10, PY + 166, 60, 36, s.chip === "idle" ? "box" : "cmp", 6) +
    text(px + 40, PY + 181, "count", "sm mut") +
    text(px + 40, PY + 196, s.val, "b");
  if (s.sq) {
    const cls = FINAL[i].map(f =>
      f === "run" ? "act" : f === "skip" ? "off" : "panel"
    );
    cls.forEach((c, k) => {
      if (k < s.sq) g += rect(px + 24 + k * 20, PY + 216, 14, 14, c, 3);
    });
    if (s.sq >= 4) g += text(px + 120, PY + 227, SUMMARY[i], "sm b", "start");
  }
  if (s.dot) g += circle(s.dot[0], s.dot[1], 6, "act");
  return g;
}

const draw = (a: PS, b: PS) => panel(0, a) + panel(1, b);
const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);
const both = (
  f: (i: number) => Pt[],
  n: number,
  mk: (i: number, p: Pt) => PS
) => {
  const a = mv(f(0), n);
  const b = mv(f(1), n);
  return a.map((p, k) => draw(mk(0, p), mk(1, b[k])));
};

export const viz: NetViz = {
  title: "state 를 읽는 위치가 다시 실행되는 범위를 정합니다",
  label:
    "count 를 CounterScreen 본문에서 읽을 때와 Button 의 content 람다에서 읽을 때, 값이 바뀌면 다시 실행되는 컴포저블이 어떻게 다른지 비교하는 과정",
  W: 680,
  H: 280,
  scenes() {
    const rev = (i: number) => [...readPath(i)].reverse();
    const s1 = [
      ...both(rev, 10, (_, p) => ps({ dot: p })),
      ...hold(draw(ps({ read: true }), ps({ read: true })), 2),
    ];
    const tap = (i: number): Pt[] => {
      const px = PX[i];
      return [
        [px + 274, PY + 120],
        [px + 300, PY + 120],
        [px + 300, PY + 226],
        [px + 40, PY + 226],
        [px + 40, PY + 204],
      ];
    };
    const s2 = [
      ...both(tap, 12, (_, p) => ps({ read: true, dot: p })),
      ...hold(
        draw(
          ps({ read: true, val: 1, chip: "inval" }),
          ps({ read: true, val: 1, chip: "inval" })
        ),
        3
      ),
    ];
    const base = { read: true, val: 1, chip: "inval" as St };
    const s3 = [
      ...both(readPath, 10, (_, p) => ps({ ...base, dot: p })),
      ...hold(
        draw(
          ps({ ...base, nodes: ["inval", "idle", "idle", "idle"] }),
          ps({ ...base, nodes: ["idle", "idle", "idle", "inval"] })
        ),
        3
      ),
    ];
    const c0 = cen(PX[0]).map(([x, y]) => [x, y - 20] as Pt);
    const left = (j: number, dot: Pt): PS => {
      const nodes = IDLE.map((_, q) => (q <= j ? FINAL[0][q] : "idle")) as St[];
      const tags = ["실행", "건너뜀", "건너뜀", "실행"].map((t, q) =>
        q <= j ? t : ""
      );
      return ps({ ...base, nodes, tags, dot });
    };
    const lf: PS[] = [];
    for (let j = 0; j < 4; j++) {
      for (let h = 0; h < 2; h++) lf.push(left(j, c0[j]));
      if (j < 3) mv([c0[j], c0[j + 1]], 3).forEach(p => lf.push(left(j, p)));
    }
    const lm: Pt = [cen(PX[1])[3][0], cen(PX[1])[3][1] - 20];
    const right = (k: number): PS =>
      ps({
        ...base,
        nodes: ["idle", "idle", "idle", k < 2 ? "inval" : "run"],
        tags:
          k < 2 ? NOTAG : ["호출 안 됨", "호출 안 됨", "호출 안 됨", "실행"],
        dot: lm,
        name: k >= 2,
      });
    const s4 = lf.map((a, k) => draw(a, right(k)));
    s4.push(s4[s4.length - 1], s4[s4.length - 1]);
    const fin = (sq: number) =>
      draw(
        ps({
          ...base,
          nodes: FINAL[0],
          tags: ["실행", "건너뜀", "건너뜀", "실행"],
          sq,
        }),
        ps({
          ...base,
          nodes: FINAL[1],
          tags: ["호출 안 됨", "호출 안 됨", "호출 안 됨", "실행"],
          sq,
          name: true,
        })
      );
    const s5 = [1, 2, 3, 4, 4].map(fin);
    return [
      sc(
        "count 를 읽는 곳이 왼쪽은 CounterScreen 본문, 오른쪽은 content 람다이고, 런타임이 읽은 범위를 기록합니다.",
        s1,
        85
      ),
      sc("버튼을 누르면 count 가 바뀝니다.", s2, 85),
      sc("바뀐 state 를 읽은 범위만 무효화됩니다.", s3, 85),
      sc(
        "왼쪽은 본문부터 다시 실행돼 Header·Button 은 건너뛰고, 오른쪽은 람다만 실행됩니다.",
        s4,
        85
      ),
      sc(
        "같은 클릭에 왼쪽은 2개가 실행되고 오른쪽은 1개만 실행됩니다.",
        s5,
        140
      ),
    ];
  },
};
