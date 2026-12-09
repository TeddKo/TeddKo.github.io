import { rect, text, type NetViz, type Scene } from "./svg.ts";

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

const fmt = (d: Doc) =>
  "{ " +
  Object.entries(d)
    .map(([k, v]) => k + ": " + (typeof v === "string" ? '"' + v + '"' : v))
    .join(", ") +
  " }";

type S = {
  col?: boolean;
  docs: Doc[];
  hl?: number;
  lNote?: string;
  rNote?: string;
  rule?: string;
  out?: string;
  outCls?: string;
};

function draw(s: S): string {
  let g =
    rect(4, 4, 332, 262, "panel", 8) +
    rect(344, 4, 332, 262, "panel", 8) +
    text(16, 26, "테이블 (RDBMS)", "h", "start") +
    text(356, 26, "컬렉션 (문서)", "h", "start");
  g += rect(16, 40, 60, 24, "off", 4) + text(46, 57, "id", "sm b");
  g += rect(76, 40, 100, 24, "off", 4) + text(126, 57, "status", "sm b");
  if (s.col)
    g += rect(176, 40, 100, 24, "cmp", 4) + text(226, 57, "coupon", "sm b hot");
  V1.forEach((r, i) => {
    const y = 68 + i * 30;
    g += rect(16, y, 60, 26, "box", 4) + text(46, y + 18, r._id, "mono sm");
    g +=
      rect(76, y, 100, 26, "box", 4) + text(126, y + 18, r.status, "mono sm");
    if (s.col)
      g +=
        rect(176, y, 100, 26, "cmp", 4) +
        text(226, y + 18, "NULL", "mono sm mut");
  });
  s.docs.forEach((d, i) => {
    const y = 40 + i * 34;
    const hot = i === s.hl;
    g +=
      rect(356, y, 308, 28, hot ? "cmp" : "box", 5) +
      text(366, y + 19, fmt(d), "mono sm" + (hot ? " hot" : ""), "start");
  });
  if (s.rule)
    g +=
      rect(356, 212, 308, 26, "bluebox", 5) +
      text(510, 230, s.rule, "sm b inv");
  if (s.out) g += text(510, 257, s.out, "b " + (s.outCls ?? "hot"));
  if (s.lNote) g += text(170, 240, s.lNote, "b hot");
  if (s.rNote && !s.out) g += text(510, 240, s.rNote, "b hot");
  return g;
}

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
    return [
      {
        svg: draw({ docs: V1 }),
        caption: "주문 3건이 있습니다. 여기에 쿠폰 정보를 추가해야 합니다.",
      },
      {
        svg: draw({
          docs: V1,
          col: true,
          lNote: "ALTER TABLE: 기존 행 " + rows.length + "건에 모두 새 열",
        }),
        caption:
          "RDBMS 는 ALTER TABLE 한 번에 기존 행까지 새 열이 생깁니다. 값은 NULL 입니다.",
      },
      {
        svg: draw({
          docs: docs2,
          hl: 3,
          rNote: "새 문서에만 coupon (모양 " + shapes(docs2) + "가지)",
        }),
        caption:
          "NoSQL 은 스키마 변경 없이 새 문서에만 coupon 을 넣습니다. 기존 문서는 그대로입니다.",
      },
      {
        svg: draw({
          docs: docs2,
          col: true,
          rNote: "앱이 coupon 있는 문서와 없는 문서를 모두 읽어야 함",
        }),
        caption:
          "컬렉션에 두 버전이 섞입니다. 애플리케이션이 두 모양을 모두 읽어야 합니다.",
      },
      {
        svg: draw({
          col: true,
          docs: docs3,
          hl: 4,
          lNote: "없는 열에 쓰면 오류",
          rNote: "오타 stauts 가 그대로 저장 (모양 " + shapes(docs3) + "가지)",
        }),
        caption:
          "검증이 없으면 오타 필드(stauts)처럼 모양이 제멋대로 갈라집니다.",
      },
      {
        svg: draw({
          col: true,
          docs: docs3,
          hl: 4,
          rule: "규칙: " + REQUIRED[0] + " 필수 · 위반 시 error",
          out: validate(TYPO, "error") === "reject" ? "삽입 거부" : "저장",
        }),
        caption:
          "컬렉션에 규칙을 걸면 어긋나는 삽입과 갱신을 기본으로 거부합니다.",
      },
      {
        svg: draw({
          col: true,
          docs: docs3,
          hl: 4,
          rule: "규칙: " + REQUIRED[0] + " 필수 · 위반 시 warn",
          out: validate(TYPO, "warn") === "warn" ? "저장 + 경고 기록" : "저장",
        }),
        caption:
          "경고만 남기게 할 수도 있습니다. 저장은 되고 위반은 경고로 남습니다.",
      },
    ];
  },
};
