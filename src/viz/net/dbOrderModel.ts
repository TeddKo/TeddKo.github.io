import {
  arrow,
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

/** 주문 1001 한 건을 읽을 때 건드리는 저장 단위 수. */
export const READ_UNITS = { relational: 3, mongo: 1, dynamo: 1 } as const;

type Pt = [number, number];
const pt = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
/** 꼭짓점을 차례로 지나며 구간마다 n 걸음. 구간 끝 걸음에서 arrived 가 true. */
const route = <T>(
  pts: Pt[],
  n: number,
  f: (p: Pt, leg: number, arrived: boolean) => T
): T[] =>
  pts
    .slice(1)
    .flatMap((b, i) => tween(n, t => f(pt(pts[i], b, t), i, t === 1)));

const START: Pt = [108, 118];
const dot = (p: Pt, cls = "act") => circle(p[0], p[1], 7, cls);
const client = (label: string) =>
  rect(12, 100, 96, 36, "box", 6) + text(60, 123, label, "b");
const head = (title: string, n: number) =>
  text(16, 24, title, "h", "start") +
  text(664, 24, "읽은 단위 " + n, "h hot", "end");

const TX = [160, 320, 480];
const TABLES: [string, string[]][] = [
  ["orders", ["id 1001", "고객 77"]],
  ["order_items", ["(1001, 1) 501", "(1001, 2) 733"]],
  ["products", ["501 키보드", "733 마우스"]],
];

function relational(p: Pt | null, reached: number): string {
  let g = head("관계형", reached) + client("주문 1001");
  TABLES.forEach(([name, rows], i) => {
    const on = i < reached;
    g +=
      rect(TX[i], 70, 130, 84, on ? "cmp" : "box", 6) +
      text(TX[i] + 65, 88, name, "b" + (on ? " hot" : "")) +
      rows
        .map((r, k) => text(TX[i] + 10, 108 + k * 16, r, "mono sm", "start"))
        .join("");
  });
  g += arrow(318, 100, 292, 100, "wire") + arrow(452, 100, 478, 100, "wire");
  if (reached === 3) g += text(340, 200, "JOIN", "h hot");
  return g + (p ? dot(p) : "");
}

const DOC = [
  ["주문 1001 · 고객 77", "항목 키보드 ×1", "항목 마우스 ×2"],
  ["META · 고객 77", "ITEM#001 · 키보드", "ITEM#002 · 마우스"],
];

function mongo(p: Pt | null, on: boolean, back: boolean): string {
  return (
    head("MongoDB", on ? 1 : 0) +
    client("주문 1001") +
    rect(250, 70, 200, 96, on ? "cmp" : "box", 6) +
    text(350, 88, "주문 문서", "b" + (on ? " hot" : "")) +
    DOC[0].map((l, k) => text(262, 108 + k * 16, l, "sm", "start")).join("") +
    (p ? dot(p, back ? "bluebox" : "act") : "")
  );
}

function dynamo(p: Pt | null, row: number): string {
  let g =
    head("DynamoDB", row >= 0 ? 1 : 0) +
    client("주문 1001") +
    rect(180, 44, 330, 128, "panel", 8) +
    text(196, 62, "PK ORDER#1001", "mono sm b", "start");
  DOC[1].forEach((l, k) => {
    g +=
      rect(196, 72 + k * 30, 298, 26, k <= row ? "cmp" : "box", 4) +
      text(206, 89 + k * 30, l, "mono sm" + (k <= row ? " hot" : ""), "start");
  });
  return g + (p ? dot(p) : "");
}

function gsi(p: Pt | null, stage: number, back: boolean): string {
  let g =
    text(16, 24, "DynamoDB GSI", "h", "start") +
    rect(12, 100, 96, 36, "box", 6) +
    text(60, 123, "고객 77", "b") +
    rect(180, 36, 330, 118, "panel", 8) +
    text(196, 54, "PK ORDER#1001", "mono sm b", "start");
  DOC[1].forEach((l, k) => {
    g +=
      rect(196, 62 + k * 28, 298, 24, "box", 4) +
      text(206, 78 + k * 28, l, "mono sm", "start");
  });
  g +=
    rect(180, 166, 330, 76, stage >= 1 ? "cmp" : "box", 8) +
    text(
      196,
      184,
      "GSI1 · META 에만",
      "sm b" + (stage >= 1 ? " hot" : ""),
      "start"
    ) +
    text(196, 204, "GSI1PK CUSTOMER#77", "mono sm", "start") +
    text(196, 224, "GSI1SK 2026-11-09T12:40:00Z#1001", "mono sm", "start");
  return g + (p ? dot(p, back ? "bluebox" : "act") : "");
}

function bars(t: number): string {
  const cols: [string, string, number, string][] = [
    ["관계형", "테이블 수", READ_UNITS.relational, "act"],
    ["MongoDB", "문서 수", READ_UNITS.mongo, "bluebox"],
    ["DynamoDB", "Query 수", READ_UNITS.dynamo, "bluebox"],
  ];
  let g = text(16, 24, "주문 1001 읽기 · 단위는 모델마다 다름", "h", "start");
  cols.forEach(([name, unit, n, cls], i) => {
    const x = 90 + i * 200;
    const h = lerp(0, n * 36, t);
    g +=
      (h > 0.5 ? rect(x + 30, 206 - h, 80, h, cls, 4) : "") +
      text(x + 70, 198 - h, Math.round(lerp(0, n, t)), "h hot") +
      text(x + 70, 228, name, "b") +
      text(x + 70, 246, unit, "sm mut");
  });
  return g;
}

export const viz: NetViz = {
  title: "같은 주문 1001 이 모델마다 어떻게 바뀌나",
  label:
    "같은 주문 한 건을 관계형 테이블 분할, MongoDB 문서 내장, DynamoDB PK SK 항목으로 표현하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const mk = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 80,
      caption,
    });
    const rel = route(
      [START, [225, 142], [385, 142], [545, 142]],
      4,
      (p, leg, arr) => relational(p, leg + (arr ? 1 : 0))
    );
    const mg = [
      ...route([START, [350, 157]], 6, (p, _l, arr) => mongo(p, arr, false)),
      ...route([[350, 157], START], 5, (p, _l, _a) => mongo(p, true, true)),
    ];
    const dy = route(
      [START, [186, 85], [186, 115], [186, 145]],
      4,
      (p, leg, arr) => dynamo(p, arr ? leg : leg - 1)
    );
    const gs = [
      ...route([START, [186, 204]], 5, (p, _l, arr) =>
        gsi(p, arr ? 1 : 0, false)
      ),
      ...route([[186, 204], START], 5, p => gsi(p, 1, true)),
    ];
    return [
      mk(rel, "관계형은 주문 한 건을 읽으려고 테이블 3개를 JOIN 합니다."),
      mk(mg, "MongoDB 는 항목을 내장한 문서 하나만 읽습니다."),
      mk(
        dy,
        "DynamoDB 는 PK 하나로 헤더와 항목을 SK 순서로 한 번에 Query 합니다."
      ),
      mk(
        gs,
        "고객별 목록은 META 항목에만 있는 GSI 에서 최신순으로 바로 읽습니다."
      ),
      mk(
        tween(8, t => bars(t)),
        "읽는 단위는 테이블 3개, 문서 1개, 파티션 Query 1회입니다."
      ),
    ];
  },
};
