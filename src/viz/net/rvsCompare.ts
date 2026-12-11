import { speed, head, scene, type NS, type Pt } from "./rvsCommon.ts";
import { circle, line, moveAlong, rect, text, type NetViz } from "./svg.ts";

const W = 680;
const H = 406;
const cy = (r: number) => 76 + r * 66;
const FW = ["React", "Vue", "Svelte", "Angular", "SolidJS"];
const CLK_X = 80;
const CNT_X = 160;
const KID_X = 250;
const KID_DY = 16;
const CIRC = [320, 366, 412];
const CHIP_X = 298;
const CHIP_W = 124;
const CHIP_CX = CHIP_X + CHIP_W / 2;
const DOMX = [478, 520, 562];
const WAIT_X = 446;
const NAMES = ["Counter", "Label", "Icon"];
const CHIP = ["", "", "DOM 수정 코드", "변경 감지", "읽던 표현식"];
const VDOM = [true, true, false, false, false];
const COL_X = 594;

type K = "soft" | "box" | "act" | "cmp" | "off";
export type Row = {
  clk: boolean;
  st: number;
  tree: NS[];
  chip: boolean;
  circ: K[];
  dot: Pt | null;
  dom: boolean;
  num: [number, number];
  hl: number;
};

const CLS = { idle: "box", run: "act", hit: "cmp", skip: "off" };

const row0 = (): Row => ({
  clk: false,
  st: 0,
  tree: ["idle", "idle", "idle"],
  chip: false,
  circ: ["soft", "soft", "soft"],
  dot: null,
  dom: false,
  num: [0, 0],
  hl: -1,
});

function drawRow(r: number, o: Row): [string, string] {
  const y = cy(r);
  let s = rect(6, y - 31, 668, 62, "panel", 8);
  let t = text(16, y + 4, FW[r], "b", "start");
  s += rect(CLK_X - 16, y - 11, 32, 22, o.clk ? "act" : "box", 6);
  t += text(CLK_X, y + 4, "클릭", o.clk ? "sm b inv" : "sm b");
  s += line(CNT_X + 28, y, KID_X - 28, y - KID_DY, "wire faint");
  s += line(CNT_X + 28, y, KID_X - 28, y + KID_DY, "wire faint");
  const pos: Pt[] = [
    [CNT_X, y],
    [KID_X, y - KID_DY],
    [KID_X, y + KID_DY],
  ];
  pos.forEach(([x, py], i) => {
    s += rect(x - 28, py - 11, 56, 22, CLS[o.tree[i]], 6);
    t += text(
      x,
      py + 4,
      NAMES[i],
      o.tree[i] === "run" ? "b inv" : o.tree[i] === "skip" ? "sm mut" : "b"
    );
  });
  t += text(CNT_X, y + 25, "상태 " + o.st, "sm mut");
  if (VDOM[r]) {
    o.circ.forEach((k, i) => {
      s += circle(CIRC[i], y - 4, 9, k);
      t += text(CIRC[i], y + 20, NAMES[i], "sm mut");
    });
  } else {
    s += rect(CHIP_X, y - 11, CHIP_W, 22, o.chip ? "act" : "box", 6);
    t += text(CHIP_CX, y + 4, CHIP[r], o.chip ? "sm b inv" : "sm b");
    t += text(CHIP_CX, y + 25, "가상 DOM 없음", "sm mut");
  }
  DOMX.forEach((x, i) => {
    const on = i === 1 && o.dom;
    s += rect(x - 17, y - 14, 34, 20, on ? "bluebox" : "box", 5);
    t += text(x, y + 20, NAMES[i], "sm mut");
    if (i === 1) t += text(x, y + 1, o.dom ? 1 : 0, on ? "sm b inv" : "sm b");
  });
  const nums = [o.num[0], o.num[1], o.dom ? 1 : 0];
  ["재실행 ", "비교 ", "고친 노드 "].forEach((n, i) => {
    t += text(
      COL_X,
      y - 9 + i * 15,
      n + nums[i],
      o.hl === i ? "sm b blue" : nums[i] ? "sm b" : "sm mut",
      "start"
    );
  });
  return [s, t];
}

function draw(rows: Row[], h: string): string {
  let s = head(h);
  let t = "";
  const hd: [number, string][] = [
    [205, "컴포넌트"],
    [360, "가상 DOM · 갱신 경로"],
    [520, "실제 DOM"],
    [630, "횟수"],
  ];
  for (const [x, l] of hd) t += text(x, 38, l, "sm mut");
  let d = "";
  rows.forEach((o, r) => {
    const [a, b] = drawRow(r, o);
    s += a;
    t += b;
    if (o.dot) d += circle(o.dot[0], o.dot[1], 5, "act");
  });
  const ly = 394;
  let g =
    circle(250, ly - 4, 6, "act") +
    text(260, ly, "실행·신호", "sm mut", "start");
  g +=
    rect(340, ly - 10, 16, 12, "cmp", 3) +
    text(362, ly, "변경 지점", "sm mut", "start");
  g +=
    rect(450, ly - 10, 16, 12, "bluebox", 3) +
    text(472, ly, "고쳐진 DOM", "sm mut", "start");
  g +=
    rect(568, ly - 10, 16, 12, "off", 3) +
    text(590, ly, "건너뜀", "sm mut", "start");
  return s + d + t + g;
}

const pts = (p: Pt[], n: number) => moveAlong(p, n, (x, y): Pt => [x, y]);
const hold = (r: Row, n: number): Row[] => Array.from({ length: n }, () => r);
const dotted = (r: Row, p: Pt[]): Row[] => p.map(d => ({ ...r, dot: d }));
const frames = (rows: Row[][], h: string, tail = 4): string[] => {
  const n = Math.max(...rows.map(a => a.length)) + tail;
  return Array.from({ length: n }, (_, k) =>
    draw(
      rows.map(a => a[Math.min(k, a.length - 1)]),
      h
    )
  );
};
const last = (a: Row[]) => a[a.length - 1];

const click = (r: number, b: Row): Row[] => {
  const y = cy(r);
  const on = { ...b, clk: true };
  const end: Row = { ...b, tree: ["hit", "idle", "idle"], st: 1 };
  return [
    ...hold(on, 2),
    ...dotted(
      on,
      pts(
        [
          [98, y],
          [130, y],
        ],
        6
      )
    ),
    ...hold(end, 1),
  ];
};

const rerun = (r: number, b: Row): Row[] => {
  const y = cy(r);
  const run = (tree: NS[], n: number): Row => ({ ...b, tree, num: [n, 0] });
  if (r === 0) {
    const a = run(["run", "idle", "idle"], 1);
    const c = run(["run", "run", "idle"], 2);
    const d = run(["run", "run", "run"], 3);
    const kid = (dy: number) =>
      pts(
        [
          [190, y],
          [KID_X - 30, y + dy],
        ],
        5
      );
    const out = pts(
      [
        [190, y],
        [CIRC[0] - 12, y - 4],
      ],
      6
    );
    const e: Row = { ...d, circ: ["act", "act", "act"] };
    return [
      ...hold(a, 2),
      ...dotted(a, kid(-KID_DY)),
      ...hold(c, 1),
      ...dotted(c, kid(KID_DY)),
      ...hold(d, 1),
      ...dotted(d, out),
      e,
    ];
  }
  if (r === 1) {
    const a = run(["run", "idle", "idle"], 1);
    const out = pts(
      [
        [190, y],
        [CIRC[0] - 12, y - 4],
      ],
      6
    );
    const e: Row = { ...a, circ: ["off", "act", "off"] };
    return [...hold(a, 2), ...dotted(a, out), e];
  }
  const toChip = pts(
    [
      [190, y],
      [CHIP_X - 2, y],
    ],
    8
  );
  const a: Row = { ...b, chip: true };
  if (r === 3) {
    const c = {
      ...a,
      tree: ["run", "idle", "idle"] as NS[],
      num: [1, 0] as [number, number],
    };
    const d = {
      ...c,
      tree: ["run", "run", "idle"] as NS[],
      num: [2, 0] as [number, number],
    };
    return [
      ...hold(b, 2),
      ...dotted(b, toChip),
      ...hold(a, 2),
      ...hold(c, 2),
      ...hold(d, 1),
    ];
  }
  return [...hold(b, 2), ...dotted(b, toChip), ...hold(a, 1)];
};

const compare = (r: number, b: Row): Row[] => {
  const y = cy(r);
  if (r === 0) {
    const at = (i: number): Pt => [CIRC[i], y - 4];
    const out: Row[] = [...hold(b, 1)];
    let cur = b;
    for (let i = 0; i < 3; i++) {
      if (i) out.push(...dotted(cur, pts([at(i - 1), at(i)], 4)));
      out.push(...hold({ ...cur, dot: at(i) }, 2));
      const circ = [...cur.circ];
      circ[i] = i === 1 ? "cmp" : "box";
      cur = { ...cur, circ, num: [cur.num[0], i + 1] };
      out.push({ ...cur, dot: at(i) });
    }
    return out;
  }
  if (r === 1) {
    const p: Pt = [CIRC[1], y - 4];
    const out: Row[] = hold({ ...b, dot: p }, 3);
    const cur: Row = {
      ...b,
      circ: ["off", "cmp", "off"],
      num: [b.num[0], 1],
      dot: p,
    };
    return [...out, ...hold(cur, 2)];
  }
  const cur: Row = { ...b, chip: false };
  return [
    ...hold({ ...b, dot: [CHIP_CX, y - 12] }, 2),
    ...dotted(
      cur,
      pts(
        [
          [CHIP_CX, y - 12],
          [CHIP_CX, y - 22],
          [WAIT_X, y - 22],
        ],
        8
      )
    ),
  ];
};

const toDom = (r: number, b: Row): Row[] => {
  const y = cy(r);
  const from: Pt = VDOM[r] ? [CIRC[1], y - 4] : [WAIT_X, y - 22];
  const route: Pt[] = VDOM[r]
    ? [from, [CIRC[1], y - 22], [DOMX[1], y - 22], [DOMX[1], y - 15]]
    : [from, [DOMX[1], y - 22], [DOMX[1], y - 15]];
  const n = VDOM[r] ? 10 : 6;
  const wait = VDOM[r] ? 0 : 4;
  const end: Row = { ...b, dot: null, dom: true, chip: false };
  return [
    ...hold({ ...b, dot: from }, wait + 1),
    ...dotted(b, pts(route, n)),
    ...hold(end, 2),
  ];
};

const result = (b: Row): Row[] => [0, 1, 2].map(i => ({ ...b, hl: i }));

export const viz: NetViz = {
  title: "같은 클릭이 다섯 프레임워크에서 퍼지는 범위",
  label:
    "같은 클릭 한 번이 React, Vue, Svelte, Angular, SolidJS 에서 다시 실행되는 범위와 비교 단계를 거쳐 실제 DOM 노드 하나를 고치는 과정",
  W,
  H,
  scenes() {
    const rs = [0, 1, 2, 3, 4];
    const b0 = rs.map(() => row0());
    const a1 = rs.map(r => click(r, b0[r]));
    const a2 = rs.map(r => rerun(r, last(a1[r])));
    const a3 = rs.map(r => compare(r, last(a2[r])));
    const a4 = rs.map(r => toDom(r, last(a3[r])));
    const a5 = rs.map(r => result(last(a4[r])));
    return speed(
      [
        scene(
          frames(a1, "같은 클릭 한 번", 1),
          "같은 클릭이 모든 줄의 Counter 상태를 0 에서 1 로 바꿉니다."
        ),
        scene(
          frames(a2, "다시 실행되는 범위", 2),
          "예시에서 React 는 자식까지, Vue 는 Counter 만 다시 실행하고, Angular 는 변경 감지 뒤 템플릿이 실행됩니다. Svelte 와 SolidJS 는 컴포넌트 재실행이 없습니다."
        ),
        scene(
          frames(a3, "비교 단계", 2),
          "React 는 새 가상 DOM 을 노드마다 비교하고 Vue 는 동적 노드만 비교합니다. 나머지는 가상 DOM 비교가 없습니다."
        ),
        scene(
          frames(a4, "실제 DOM 수정", 1),
          "실제 DOM 에서 Label 노드 하나만 고쳐집니다."
        ),
        scene(
          frames(a5, "줄별 횟수", 0),
          "재실행과 비교 횟수는 줄마다 다르고 고친 노드는 같습니다."
        ),
      ],
      85
    );
  },
};
