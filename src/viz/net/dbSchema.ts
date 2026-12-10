import {
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Doc = Record<string, string | number>;
export const V1: Doc[] = [
  { _id: 1, status: "PAID" },
  { _id: 2, status: "SHIPPED" },
  { _id: 3, status: "PAID" },
];
export const V2: Doc = { _id: 4, status: "PAID", coupon: "A10" };
export const TYPO: Doc = { _id: 5, stauts: "PAID" };
export const REQUIRED = ["status"];

/** 문서 모양(필드 이름 집합)이 몇 가지인지. */
export const shapes = (docs: Doc[]) =>
  new Set(docs.map(d => Object.keys(d).sort().join(","))).size;
/** ALTER TABLE ADD COLUMN: 기존 행까지 모두 새 열을 갖고 값은 NULL 이다. */
export const addColumn = (rows: Doc[], col: string) =>
  rows.map(r => ({ ...r, [col]: "NULL" }));
export type Action = "error" | "warn";
/** 필수 필드가 없으면 error 는 거부, warn 은 저장하고 경고만 남긴다. */
export const validate = (d: Doc, action: Action) =>
  REQUIRED.every(f => f in d) ? "ok" : action === "error" ? "reject" : "warn";

type Pt = [number, number];
const pt = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

const fmt = (d: Doc) =>
  "{ " +
  Object.entries(d)
    .map(([k, v]) => k + ": " + (typeof v === "string" ? '"' + v + '"' : v))
    .join(", ") +
  " }";

const SLOT = (i: number) => 40 + i * 30;
const ROW = (i: number) => 68 + i * 30;
const IN: Pt = [600, 242];

type Chip = { p: Pt; label: string; cls?: string };
type S = {
  col?: number;
  nulls?: number;
  docs: Doc[];
  hl?: number;
  rule?: string;
  ruleY?: number;
  ruleHit?: boolean;
  chip?: Chip;
  lNote?: string;
  rNote?: string;
  drop?: Pt;
  mark?: [number, number, string];
};

const chipSvg = ({ p, label, cls = "act" }: Chip) =>
  rect(p[0] - 62, p[1] - 11, 124, 22, cls, 11) +
  text(p[0], p[1] + 4, label, "mono sm b" + (cls === "act" ? " inv" : ""));

function draw(s: S): string {
  const col = s.col ?? 0;
  let g =
    rect(4, 4, 332, 262, "panel", 8) +
    rect(344, 4, 332, 262, "panel", 8) +
    text(16, 26, "테이블 (RDBMS)", "h", "start") +
    text(356, 26, "컬렉션 (문서)", "h", "start");
  g += rect(16, 40, 60, 24, "off", 4) + text(46, 57, "id", "sm b");
  g += rect(76, 40, 100, 24, "off", 4) + text(126, 57, "status", "sm b");
  if (col > 0)
    g +=
      rect(176, 40, 100 * col, 24, "cmp", 4) +
      (col === 1 ? text(226, 57, "coupon", "sm b hot") : "");
  V1.forEach((r, i) => {
    const y = ROW(i);
    g += rect(16, y, 60, 26, "box", 4) + text(46, y + 18, r._id, "mono sm");
    g +=
      rect(76, y, 100, 26, "box", 4) + text(126, y + 18, r.status, "mono sm");
    if ((s.nulls ?? 0) > i)
      g +=
        rect(176, y, 100, 26, "cmp", 4) +
        text(226, y + 18, "NULL", "mono sm mut");
  });
  s.docs.forEach((d, i) => {
    const hot = i === s.hl;
    g +=
      rect(356, SLOT(i), 308, 26, hot ? "cmp" : "box", 5) +
      text(366, SLOT(i) + 18, fmt(d), "mono sm" + (hot ? " hot" : ""), "start");
  });
  if (s.mark) g += text(654, SLOT(s.mark[0]) + 18, s.mark[2], "b hot", "end");
  if (s.rule) {
    const y = s.ruleY ?? 200;
    g +=
      rect(356, y, 308, 24, s.ruleHit ? "act" : "bluebox", 5) +
      text(366, y + 16, s.rule, "sm b inv", "start");
  }
  if (s.drop) g += circle(s.drop[0], s.drop[1], 6, "act");
  if (s.chip) g += chipSvg(s.chip);
  if (s.lNote) g += text(170, 258, s.lNote, "b hot");
  if (s.rNote) g += text(510, 258, s.rNote, "b hot");
  return g;
}

const mk = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 130,
  caption,
});

export const viz: NetViz = {
  title: "스키마 변경: ALTER TABLE 과 문서의 버전 혼재",
  label:
    "RDBMS 는 ALTER TABLE 로 모든 행에 새 열을 만들고 문서 DB 는 새 문서에만 필드를 넣어 모양이 섞이며 스키마 검증이 어긋난 문서를 거부하거나 경고하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const rows = addColumn(V1, "coupon");
    const docs2 = [...V1, V2];
    const docs3 = [...docs2, TYPO];
    const alter = [
      ...tween(3, t => draw({ docs: V1, col: t })),
      ...tween(6, t => {
        const y = lerp(52, 146, t);
        return draw({
          docs: V1,
          col: 1,
          nulls: [0, 1, 2].filter(i => y > ROW(i) + 13).length,
          drop: t < 1 ? [184, y] : undefined,
        });
      }),
      draw({
        docs: V1,
        col: 1,
        nulls: 3,
        lNote: "행 " + rows.length + "건 모두 · DEFAULT 없으면 NULL",
      }),
    ];
    const l2 = { col: 1, nulls: 3 };
    const add = [
      ...tween(7, t =>
        draw({
          ...l2,
          docs: V1,
          chip: { p: pt(IN, [IN[0], SLOT(3) + 13], t), label: "id 4 · coupon" },
        })
      ),
      draw({
        ...l2,
        docs: docs2,
        hl: 3,
        rNote: "모양 " + shapes(docs2) + "가지",
      }),
    ];
    const typoUp = tween(6, t => ({
      chip: { p: pt(IN, [IN[0], SLOT(4) + 13], t), label: "id 5 · stauts" },
    }));
    const typo = [
      ...typoUp.map(c => draw({ ...l2, docs: docs2, ...c })),
      draw({
        ...l2,
        docs: docs3,
        hl: 4,
        rNote: "모양 " + shapes(docs3) + "가지",
      }),
    ];
    const gate = (action: Action) => REQUIRED[0] + " 필수 · " + action;
    const rY = 160;
    const reject = [
      ...tween(6, t =>
        draw({
          ...l2,
          docs: docs2,
          rule: gate("error"),
          ruleY: rY,
          ruleHit: t === 1,
          chip: {
            p: pt([IN[0], 258], [IN[0], rY + 35], t),
            label: "id 5 · stauts",
          },
        })
      ),
      ...tween(3, t =>
        draw({
          ...l2,
          docs: docs2,
          rule: gate("error"),
          ruleY: rY,
          chip: {
            p: pt([IN[0], rY + 35], [IN[0], 246], t),
            label: "id 5 · stauts",
            cls: "off",
          },
        })
      ),
      draw({
        ...l2,
        docs: docs2,
        rule: gate("error"),
        ruleY: rY,
        rNote: "삽입 거부",
      }),
    ];
    const warn = [
      ...tween(7, t =>
        draw({
          ...l2,
          docs: docs2,
          rule: gate("warn"),
          chip: { p: pt(IN, [IN[0], SLOT(4) + 13], t), label: "id 5 · stauts" },
        })
      ),
      draw({
        ...l2,
        docs: docs3,
        hl: 4,
        rule: gate("warn"),
        mark: [4, 0, "경고 기록"],
        rNote: validate(TYPO, "warn") === "warn" ? "저장 + 경고" : "",
      }),
    ];
    return [
      mk(alter, "RDBMS 는 ALTER TABLE 한 번에 기존 행까지 새 열이 생깁니다."),
      mk(add, "문서 DB 는 새 문서에만 coupon 을 넣어 두 모양이 섞입니다."),
      mk(typo, "검증이 없으면 오타 필드(stauts)도 그대로 저장됩니다."),
      mk(reject, "컬렉션에 규칙을 걸면 어긋나는 삽입을 기본으로 거부합니다."),
      mk(warn, "경고만 남기게 하면 저장은 되고 위반은 기록됩니다."),
    ];
  },
};
