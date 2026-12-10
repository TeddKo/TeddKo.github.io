import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { dot, hold, nb, route, scene, type P } from "./duiKit.ts";

const NEW = 160;
const OLD = 330;
const KEYS = ["r", "t", "b", "x", "l"] as const;
type K = (typeof KEYS)[number];
type Cls = Record<K, string>;

type S = {
  sv: number;
  sCls: string;
  nv: number;
  ov: number;
  nOp: number;
  nCls: Cls;
  oCls: Cls;
  sv2: number;
  sCls2: string;
  dots: P[];
};

const plain: Cls = { r: "box", t: "box", b: "box", x: "box", l: "box" };
const base: S = {
  sv: 0,
  sCls: "box",
  nv: 0,
  ov: 0,
  nOp: 0,
  nCls: plain,
  oCls: plain,
  sv2: 0,
  sCls2: "box",
  dots: [],
};

function tree(x0: number, v: number, c: Cls, op: number): string {
  let g =
    line(x0 + 65, 84, x0 + 20, 113) +
    line(x0 + 65, 84, x0 + 65, 113) +
    line(x0 + 65, 84, x0 + 110, 113) +
    line(x0 + 65, 136, x0 + 65, 165);
  g +=
    nb(x0 + 43, 62, 44, 22, "화면", c.r) +
    nb(x0, 114, 40, 22, "제목", c.t) +
    nb(x0 + 45, 114, 40, 22, "버튼", c.b) +
    nb(x0 + 90, 114, 40, 22, "목록", c.l) +
    nb(x0 + 41, 166, 48, 22, "글자 " + v, c.x);
  return `<g opacity="${op}">${g}</g>`;
}

function draw(s: S): string {
  let g =
    text(64, 44, "상태", "h") +
    text(NEW + 65, 44, "새 설명", "h") +
    text(OLD + 65, 44, "지난 설명", "h") +
    text(590, 44, "화면", "h");
  g += nb(14, 104, 100, 34, "count " + s.sv, s.sCls);
  g += tree(NEW, s.nv, s.nCls, s.nOp) + tree(OLD, s.ov, s.oCls, 1);
  g +=
    rect(510, 58, 160, 150, "panel", 8) +
    nb(522, 70, 136, 24, "제목") +
    nb(522, 106, 136, 34, "눌린 횟수 " + s.sv2, s.sCls2) +
    nb(522, 152, 136, 44, "목록");
  s.dots.forEach(p => (g += dot(p)));
  return g;
}

const cls = (o: Partial<Cls>): Cls => ({ ...plain, ...o });
const reuse: Cls = { ...plain, r: "off", t: "off", l: "off" };
const IN: P[] = [
  [120, 121],
  [135, 121],
  [135, 150],
  [225, 150],
  [225, 140],
];
const DOWN: P[] = [
  [225, 140],
  [225, 164],
];
const OUT: P[] = [
  [225, 196],
  [225, 214],
  [500, 214],
  [500, 121],
  [514, 121],
];
const COMPARE: Record<"b" | "x", P[]> = {
  b: [
    [225, 112],
    [225, 100],
    [395, 100],
    [395, 112],
  ],
  x: [
    [253, 177],
    [369, 177],
  ],
};

export const viz: NetViz = {
  title: "상태 변화가 화면에 닿는 경로 (예시)",
  label:
    "count 가 바뀌면 상태를 읽는 부분의 새 설명을 계산하고 지난 설명과 비교해 달라진 글자만 실제 화면에 반영하는 과정",
  W: 680,
  H: 224,
  scenes(): Scene[] {
    const one: S = { ...base, sv: 1, sCls: "cmp", ov: 0, nv: 0, sv2: 0 };
    const s1: S[] = [
      ...hold(one, 2),
      ...route(IN, 8).map((p, k) => ({
        ...one,
        nOp: Math.min(1, (k + 1) / 3),
        dots: [p],
      })),
      ...hold({ ...one, nOp: 1, nCls: cls({ b: "cmp" }) }, 2),
      ...route(DOWN, 3).map(p => ({
        ...one,
        nOp: 1,
        nCls: cls({ b: "cmp" }),
        dots: [p],
      })),
      ...hold({ ...one, nOp: 1, nv: 1, nCls: cls({ b: "cmp", x: "cmp" }) }, 3),
    ];
    const recomputed = cls({ b: "cmp", x: "cmp" });
    const after: S = { ...one, nv: 1, nOp: 1, nCls: recomputed };
    const compare = (
      e: S,
      k: "b" | "x",
      differ: boolean,
      ov: number,
      nv: number
    ): S[] => {
      const nc = { ...e.nCls, ...reuse, b: e.nCls.b, x: e.nCls.x };
      const oc = { ...e.oCls, ...reuse };
      const mid = { ...e, nv, ov, nCls: nc, oCls: oc };
      return [
        ...hold(mid, 1),
        ...route(COMPARE[k], 6).map(p => ({ ...mid, dots: [p] })),
        ...hold(
          {
            ...mid,
            nCls: { ...nc, [k]: "bluebox" },
            oCls: { ...oc, [k]: "bluebox" },
          },
          2
        ),
        ...hold(
          {
            ...mid,
            nCls: { ...nc, [k]: differ ? "act" : "box" },
            oCls: { ...oc, [k]: differ ? "act" : "box" },
          },
          2
        ),
      ];
    };
    const s2: S[] = [
      ...compare(after, "b", false, 0, 1),
      ...compare(
        { ...after, nCls: { ...recomputed, b: "box" } },
        "x",
        true,
        0,
        1
      ),
    ];
    const markC: Cls = { ...reuse, b: "box", x: "act" };
    const mark: S = { ...after, nCls: markC, oCls: markC };
    const s3: S[] = [
      ...route(OUT, 8).map(p => ({ ...mark, dots: [p] })),
      ...hold({ ...mark, sv2: 1, sCls2: "cmp" }, 3),
    ];
    const b4: S = {
      ...base,
      sv: 1,
      nv: 1,
      ov: 1,
      nOp: 1,
      sv2: 1,
      sCls2: "box",
    };
    const two: S = { ...b4, sv: 2, sCls: "cmp" };
    const s4: S[] = [
      ...hold(two, 2),
      ...route(IN, 7).map(p => ({ ...two, dots: [p] })),
      ...route(DOWN, 3).map(p => ({
        ...two,
        nCls: cls({ b: "cmp" }),
        dots: [p],
      })),
      ...compare(
        { ...two, nv: 2, nCls: recomputed, oCls: plain },
        "x",
        true,
        1,
        2
      ),
      ...route(OUT, 8).map(p => ({
        ...two,
        nv: 2,
        nCls: markC,
        oCls: markC,
        dots: [p],
      })),
      ...hold(
        { ...two, nv: 2, nCls: markC, oCls: markC, sv2: 2, sCls2: "cmp" },
        3
      ),
    ];
    return [
      scene(s1.map(draw), "읽는 버튼 아래(버튼·글자)만 다시 계산합니다."),
      scene(s2.map(draw), "새 설명과 지난 설명을 버튼·글자만 맞대어 봅니다."),
      scene(s3.map(draw), "달라진 글자만 실제 화면의 버튼 문구에 반영합니다."),
      scene(
        s4.map(draw),
        "count 가 2 가 되면 다시 계산과 비교를 거쳐 같은 경로로 화면이 맞춰집니다."
      ),
    ];
  },
};
