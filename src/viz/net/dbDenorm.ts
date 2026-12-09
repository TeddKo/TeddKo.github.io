import { line, rect, text, type NetViz, type Scene } from "./svg.ts";

export const ORDERS = 3;
/** 상품 이름 하나를 바꿀 때 고쳐야 하는 곳의 수. */
export const updates = { normalized: 1, embedded: ORDERS } as const;

const IDS = [1001, 1002, 1003];
const OLD = "키보드";
const NEW = "기계식 키보드";

type S = {
  prod: string;
  prodHl?: boolean;
  docs: string[];
  docHl: boolean[];
  showNames?: boolean;
  head?: string;
  lNote?: string;
  rNote?: string;
};

function draw(s: S): string {
  let g =
    rect(4, 4, 332, 262, "panel", 8) +
    rect(344, 4, 332, 262, "panel", 8) +
    text(16, 26, "정규화 (관계형)", "h", "start") +
    text(356, 26, "내장 (문서)", "h", "start");
  if (s.head)
    g += text(170, 62, s.head, "b hot") + text(510, 62, s.head, "b hot");
  g +=
    rect(90, 70, 160, 50, s.prodHl ? "cmp" : "box", 6) +
    text(170, 88, "products", "sm mut") +
    text(170, 108, "501 " + s.prod, "b" + (s.prodHl ? " hot" : ""));
  IDS.forEach((id, i) => {
    const x = 20 + i * 100;
    g += line(x + 45, 170, 170, 122, "wire faint");
    g += rect(x, 170, 90, 30, "box", 5) + text(x + 45, 190, "주문 " + id, "sm");
    if (s.showNames) g += text(x + 45, 218, s.prod, "sm b hot");
  });
  g += text(16, 46, "항목은 501 번 상품을 가리킵니다", "sm mut", "start");
  IDS.forEach((id, i) => {
    const x = 356 + i * 104;
    g +=
      rect(x, 100, 96, 60, s.docHl[i] ? "cmp" : "box", 6) +
      text(x + 48, 120, "주문 " + id, "sm mut") +
      text(x + 48, 146, s.docs[i], "sm b" + (s.docHl[i] ? " hot" : ""));
  });
  g += text(
    356,
    190,
    "각 문서가 상품 이름 복사본을 가집니다",
    "sm mut",
    "start"
  );
  if (s.lNote) g += text(170, 246, s.lNote, "b hot");
  if (s.rNote) g += text(510, 246, s.rNote, "b hot");
  return g;
}

export const viz: NetViz = {
  title: "상품 이름을 바꿀 때 정규화와 내장은 어떻게 다른가",
  label:
    "상품 이름 변경 시 정규화는 한 곳을 고치고 내장은 주문 문서마다 복사본을 고치는 과정과 주문 시점 이름 보존",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const none = [false, false, false];
    return [
      {
        svg: draw({ prod: OLD, docs: [OLD, OLD, OLD], docHl: none }),
        caption:
          "상품 501 '" +
          OLD +
          "' 가 주문 " +
          ORDERS +
          "건에 들어 있습니다. 정규화는 이름이 한 곳에, 내장은 문서마다 있습니다.",
      },
      {
        svg: draw({
          prod: OLD,
          docs: [OLD, OLD, OLD],
          docHl: none,
          head: OLD + " → " + NEW,
        }),
        caption: "상품 이름을 '" + NEW + "' 로 바꿔야 합니다.",
      },
      {
        svg: draw({
          prod: NEW,
          prodHl: true,
          docs: [NEW, OLD, OLD],
          docHl: [true, false, false],
          lNote: "고칠 곳 " + updates.normalized + "곳",
          rNote: "문서 1개 수정, " + (ORDERS - 1) + "개 남음",
        }),
        caption:
          "정규화는 products 한 줄만 고치면 끝입니다. 내장은 문서마다 따라가며 고쳐야 합니다.",
      },
      {
        svg: draw({
          prod: NEW,
          docs: [NEW, NEW, NEW],
          docHl: [true, true, true],
          lNote: "고칠 곳 " + updates.normalized + "곳",
          rNote: "고칠 곳 " + updates.embedded + "곳",
        }),
        caption:
          "내장은 문서 " +
          ORDERS +
          "개를 모두 고칩니다. 빠뜨리면 이름이 갈리니 갱신 일관성은 앱이 책임집니다.",
      },
      {
        svg: draw({
          prod: NEW,
          docs: [NEW, NEW, NEW],
          docHl: none,
          lNote: "읽기: 테이블 3개 JOIN",
          rNote: "읽기: 문서 1개",
        }),
        caption:
          "대신 읽을 때는 정규화가 JOIN 비용을 내고, 내장은 읽기 한 번으로 끝납니다. 읽기와 쓰기 비용을 맞바꾸는 선택입니다.",
      },
      {
        svg: draw({
          prod: NEW,
          showNames: true,
          head: "주문 시점 이름을 보존한다면",
          docs: [OLD, OLD, OLD],
          docHl: none,
          lNote: "과거 주문도 새 이름으로 보임",
          rNote: "주문 시점 이름이 남음",
        }),
        caption:
          "주문 시점의 이름과 가격을 남겨야 하는 도메인이라면 복사본이 오히려 맞는 설계입니다.",
      },
    ];
  },
};
