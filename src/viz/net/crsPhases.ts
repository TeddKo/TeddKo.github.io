import { arrow, circle, moveAlong, rect, text, type NetViz } from "./svg.ts";
import { hold, node, poly, sc, type Pt, type St } from "./crsKit.ts";

const Y0 = 44;
const RH = 68;
const SX = [230, 360, 490];
const SW = 110;
const STAGE = ["composition", "layout", "draw"];
const ROW = ["composition 에서 읽기", "layout 에서 읽기", "draw 에서 읽기"];

/** 행마다 값을 읽는 단계의 번호. */
export const READ_AT = [0, 1, 2];
/** 읽은 단계보다 앞서 건너뛰는 단계 수. */
export const skipped = (row: number) => READ_AT[row];
const API = ["", "offset { }", "drawBehind { }"];

type RS = {
  st: St[];
  tag: string[];
  val: number;
  chip: St;
  read: boolean;
  dot: Pt | null;
  sq: number;
};
const rs = (o: Partial<RS> = {}): RS => ({
  st: ["idle", "idle", "idle"],
  tag: ["", "", ""],
  val: 1,
  chip: "idle",
  read: false,
  dot: null,
  sq: 0,
  ...o,
});

const ry = (r: number) => Y0 + r * RH;

/** 칩에서 읽는 단계까지의 경로. */
const readPath = (r: number): Pt[] => {
  const y = ry(r);
  const q = READ_AT[r];
  return q === 0
    ? [
        [194, y + 22],
        [230, y + 22],
      ]
    : [
        [169, y + 4],
        [169, y - 9],
        [SX[q] + 55, y - 9],
        [SX[q] + 55, y],
      ];
};

function draw(rows: RS[]): string {
  let g = "";
  rows.forEach((s, r) => {
    const y = ry(r);
    g += text(16, y + 24, ROW[r], "b sm", "start");
    if (API[r]) g += text(16, y + 40, API[r], "mono sm mut", "start");
    g +=
      rect(144, y + 4, 50, 36, s.chip === "idle" ? "box" : "cmp", 6) +
      text(169, y + 19, "값", "sm mut") +
      text(169, y + 34, s.val, "b");
    for (let q = 0; q < 3; q++) {
      g +=
        s.tag[q] === "필요하면"
          ? rect(SX[q], y, SW, 44, "soft", 6) +
            text(SX[q] + SW / 2, y + 19, STAGE[q], "b mut") +
            text(SX[q] + SW / 2, y + 33, "필요하면", "sm mut")
          : node(SX[q], y, SW, 44, STAGE[q], s.st[q], s.tag[q]);
      if (q < 2) g += arrow(SX[q] + SW, y + 22, SX[q + 1], y + 22, "wire");
    }
    if (s.read) g += poly(readPath(r), "wire hot dash");
    if (s.sq >= 3) g += text(650, y + 11, "건너뜀 " + skipped(r), "sm b");
    for (let k = 0; k < 2; k++)
      g += rect(
        632 + k * 18,
        y + 15,
        14,
        14,
        k < Math.min(s.sq, skipped(r)) ? "off" : "panel",
        3
      );
    if (s.dot) g += circle(s.dot[0], s.dot[1], 6, "act");
  });
  return g;
}

const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);
const zip = (
  n: number,
  f: (r: number) => Pt[],
  mk: (r: number, p: Pt) => RS
) => {
  const t = [0, 1, 2].map(r => mv(f(r), n));
  return t[0].map((_, k) => draw([0, 1, 2].map(r => mk(r, t[r][k]))));
};
const all = (o: Partial<RS>) => draw([rs(o), rs(o), rs(o)]);

export const viz: NetViz = {
  title: "state 를 읽는 단계가 건너뛰는 단계를 정합니다",
  label:
    "매 프레임 바뀌는 값을 composition, layout, draw 단계 중 어디서 읽느냐에 따라 값이 바뀔 때 건너뛰는 앞 단계가 0개, 1개, 2개로 늘어나는 과정",
  W: 680,
  H: 250,
  scenes() {
    const rev = (r: number) => [...readPath(r)].reverse();
    const s1 = [
      ...zip(9, rev, (_, p) => rs({ dot: p })),
      ...hold(all({ read: true }), 2),
    ];
    const b = { read: true, val: 2, chip: "inval" as St };
    const s2 = [
      ...zip(10, readPath, (_, p) => rs({ ...b, dot: p })),
      ...hold(
        draw(
          READ_AT.map(q =>
            rs({
              ...b,
              st: [0, 1, 2].map(i => (i === q ? "inval" : "idle")) as St[],
            })
          )
        ),
        3
      ),
    ];
    const bottom = (r: number, q: number): Pt => [SX[q] + 55, ry(r) + 44];
    const row = (r: number, j: number, dot: Pt): RS => {
      const st = [0, 1, 2].map(q =>
        q <= j
          ? q > READ_AT[r]
            ? "idle"
            : q === READ_AT[r]
              ? "run"
              : "skip"
          : q === READ_AT[r]
            ? "inval"
            : "idle"
      ) as St[];
      const tag = st.map((s, q) =>
        q > j
          ? ""
          : s === "run"
            ? "다시 실행"
            : s === "skip"
              ? "건너뜀"
              : "필요하면"
      );
      return rs({ ...b, st, tag, dot });
    };
    const s3: string[] = [];
    for (let j = 0; j < 3; j++) {
      for (let h = 0; h < 2; h++)
        s3.push(draw([0, 1, 2].map(r => row(r, j, bottom(r, j)))));
      if (j < 2) {
        const t = [0, 1, 2].map(r => mv([bottom(r, j), bottom(r, j + 1)], 3));
        t[0].forEach((_, k) =>
          s3.push(draw([0, 1, 2].map(r => row(r, j, t[r][k]))))
        );
      }
    }
    s3.push(draw([0, 1, 2].map(r => row(r, 2, bottom(r, 2)))));
    const fin = (sq: number) =>
      draw([0, 1, 2].map(r => ({ ...row(r, 2, [0, 0] as Pt), dot: null, sq })));
    const s4 = [1, 2, 3, 3].map(fin);
    return [
      sc("읽는 단계가 행마다 composition, layout, draw 로 다릅니다.", s1, 130),
      sc("값이 바뀌면 그 값을 읽은 단계가 무효화됩니다.", s2, 130),
      sc(
        "읽은 단계는 다시 실행되고 앞 단계는 건너뛰며, 뒤 단계는 필요하면 실행됩니다.",
        s3,
        130
      ),
      sc(
        "composition 에서 읽으면 0개, layout 에서 읽으면 1개, draw 에서 읽으면 2개의 앞 단계를 건너뜁니다.",
        s4,
        160
      ),
    ];
  },
};
