import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

/** 주문 1001 한 건을 읽을 때 건드리는 저장 단위 수. */
export const READ_UNITS = { relational: 3, mongo: 1, dynamo: 1 } as const;

const tbl = (
  x: number,
  y: number,
  w: number,
  head: string,
  rows: string[],
  hl = false
) =>
  rect(x, y, w, 30 + rows.length * 20, hl ? "cmp" : "box", 6) +
  text(x + w / 2, y + 18, head, "b" + (hl ? " hot" : "")) +
  rows
    .map((r, i) => text(x + 8, y + 42 + i * 20, r, "mono sm", "start"))
    .join("");

function relational(hl: boolean): string {
  return (
    text(16, 24, "관계형: 테이블 3개를 외래 키로 잇습니다", "h", "start") +
    tbl(
      20,
      70,
      190,
      "orders",
      ["order_id=1001", "customer_id=77", "status=PAID"],
      hl
    ) +
    tbl(
      250,
      70,
      210,
      "order_items",
      ["(1001, 1) p=501 qty 1", "(1001, 2) p=733 qty 2"],
      hl
    ) +
    tbl(500, 70, 160, "products", ["501 키보드", "733 마우스"], hl) +
    arrow(250, 112, 212, 112, "wire") +
    arrow(460, 112, 498, 112, "wire") +
    text(231, 104, "FK", "sm mut") +
    text(479, 104, "FK", "sm mut") +
    (hl
      ? text(
          340,
          200,
          "JOIN 으로 테이블 3개를 읽어야 주문 한 건이 완성됩니다",
          "b hot"
        )
      : text(
          340,
          200,
          "상품 이름과 가격은 products 한 곳에만 있습니다",
          "sm mut"
        ))
  );
}

const DOC: [number, string][] = [
  [0, '{ _id: 1001, customerId: 77, status: "PAID",'],
  [14, "items: ["],
  [28, '{ productId: 501, name: "키보드", quantity: 1 },'],
  [28, '{ productId: 733, name: "마우스", quantity: 2 },'],
  [14, "] }"],
];

function mongo(): string {
  return (
    text(16, 24, "MongoDB: 항목을 주문 문서 안에 내장합니다", "h", "start") +
    rect(140, 60, 400, 130, "box", 6) +
    rect(150, 92, 380, 68, "cmp", 4) +
    DOC.map(([d, l], i) =>
      text(156 + d, 84 + i * 22, l, "mono sm", "start")
    ).join("") +
    text(340, 222, "문서 한 개 = 주문 한 건. 읽기 한 번으로 끝납니다", "b hot")
  );
}

const ROWS: [string, string, string][] = [
  ["ORDER#1001", "META", "customerId=77, status=PAID"],
  ["ORDER#1001", "ITEM#001", "키보드, qty=1, price=89000"],
  ["ORDER#1001", "ITEM#002", "마우스, qty=2, price=32000"],
];

function dynamo(gsi: boolean): string {
  let g = text(
    16,
    24,
    "DynamoDB: 접근 패턴으로 PK 와 SK 를 설계합니다",
    "h",
    "start"
  );
  g +=
    text(36, 54, "PK", "sm mut", "start") +
    text(176, 54, "SK", "sm mut", "start") +
    text(286, 54, "속성", "sm mut", "start");
  ROWS.forEach((r, i) => {
    const y = 64 + i * 28;
    g += rect(20, y, 640, 24, i === 0 && gsi ? "cmp" : "box", 4);
    g +=
      text(36, y + 16, r[0], "mono sm", "start") +
      text(176, y + 16, r[1], "mono sm", "start") +
      text(286, y + 16, r[2], "sm", "start");
  });
  if (!gsi) {
    g +=
      rect(14, 60, 652, 88, "soft", 6) +
      text(
        340,
        176,
        "PK = ORDER#1001 로 Query 한 번. 헤더와 항목이 SK 순서로 돌아옵니다",
        "b hot"
      );
  } else {
    g +=
      rect(20, 196, 640, 24, "box", 4) +
      text(36, 212, "GSI1PK=CUSTOMER#77", "mono sm", "start") +
      text(260, 212, "GSI1SK=2026-11-09T12:40:00Z#1001", "mono sm", "start") +
      text(20, 190, "GSI1 (META 항목에만 존재)", "sm mut", "start") +
      arrow(600, 196, 600, 90, "wire hot") +
      text(
        340,
        250,
        "고객별 주문 목록은 글로벌 보조 인덱스(GSI)로 풉니다",
        "b hot"
      );
  }
  return g;
}

function summary(): string {
  const col = (x: number, name: string, unit: string, n: string) =>
    rect(x, 50, 200, 120, "box", 8) +
    text(x + 100, 78, name, "h") +
    text(x + 100, 112, n, "h hot") +
    text(x + 100, 138, unit, "sm");
  return (
    text(16, 24, "같은 주문 1001, 읽을 때 건드리는 저장 단위", "h", "start") +
    col(20, "관계형", "테이블 3개 JOIN", String(READ_UNITS.relational)) +
    col(240, "MongoDB", "문서 1개", String(READ_UNITS.mongo)) +
    col(460, "DynamoDB", "파티션 1개 Query", String(READ_UNITS.dynamo)) +
    text(
      340,
      210,
      "대신 질문이 바뀌면: SQL 은 JOIN 만 바꾸고, DynamoDB 는 키를 다시 설계합니다",
      "sm mut"
    )
  );
}

export const viz: NetViz = {
  title: "같은 주문 1001 이 모델마다 어떻게 바뀌나",
  label:
    "같은 주문 한 건을 관계형 테이블 분할, MongoDB 문서 내장, DynamoDB PK SK 항목으로 표현하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: relational(false),
        caption:
          "주문 1001 은 고객 77 이 낸 주문이고, 항목은 키보드 1개와 마우스 2개입니다. 관계형은 이를 테이블 3개로 나눕니다.",
      },
      {
        svg: relational(true),
        caption:
          "주문 하나를 보여 주려면 orders, order_items, products 세 테이블을 JOIN 해야 합니다.",
      },
      {
        svg: mongo(),
        caption:
          "MongoDB 는 항목을 주문 문서 안에 내장합니다. 한 번에 읽고, 단일 문서 연산은 원자적입니다.",
      },
      {
        svg: dynamo(false),
        caption:
          "DynamoDB 는 PK=ORDER#1001 아래 META 와 ITEM 항목을 SK 순서로 둡니다. Query 한 번으로 모두 읽습니다.",
      },
      {
        svg: dynamo(true),
        caption:
          "고객별 주문 목록은 META 항목에만 GSI1PK=CUSTOMER#77 을 달아 글로벌 보조 인덱스로 풉니다.",
      },
      {
        svg: summary(),
        caption:
          "읽기는 단순해지지만 새 질문이 생기면 DynamoDB 는 키 설계를 다시 해야 합니다.",
      },
    ];
  },
};
