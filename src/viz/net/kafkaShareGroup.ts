import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type R = { cls: string; tag?: string };
const RX = (n: number) => 70 + n * 90;
const CXs = [110, 290, 470];

function draw(recs: R[], cons: R[], arrows: string, note: string): string {
  let g = text(16, 24, "파티션 P0", "h", "start");
  recs.forEach((r, n) => {
    g += rect(RX(n), 50, 76, 34, r.cls, 4);
    g += text(
      RX(n) + 38,
      72,
      "r" + n,
      "mono b" + (r.cls === "cmp" ? " hot" : "")
    );
    if (r.tag) g += text(RX(n) + 38, 102, r.tag, "sm mut");
  });
  cons.forEach((c, i) => {
    g += rect(CXs[i] - 40, 190, 100, 36, c.cls, 6);
    g += text(
      CXs[i] + 10,
      213,
      "C" + (i + 1),
      "b" + (c.cls === "cmp" ? " hot" : "")
    );
    if (c.tag) g += text(CXs[i] + 10, 244, c.tag, "sm mut");
  });
  return g + arrows + text(340, 270, note, "b hot");
}

const to = (n: number, c: number, cls = "wire hot") =>
  arrow(RX(n) + 38, 110, CXs[c] + 10, 188, cls);
const six = (f: (n: number) => R): R[] => [0, 1, 2, 3, 4, 5].map(f);
const plain = six(() => ({ cls: "box" }));
const idle: R = { cls: "off", tag: "놂" };
const on: R = { cls: "cmp" };

export const viz: NetViz = {
  title:
    "share group 은 같은 파티션을 여러 컨슈머가 레코드 단위로 나눠 처리합니다",
  label:
    "컨슈머 그룹에서는 파티션을 한 명이 독점하지만, share group 에서는 여러 컨슈머가 같은 파티션을 나눠 처리하고 레코드마다 ack 하는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          plain,
          [on, idle, idle],
          [0, 1, 2, 3, 4, 5].map(n => to(n, 0)).join(""),
          "컨슈머 그룹: 파티션 하나를 컨슈머 한 명이 독점합니다"
        ),
        caption:
          "컨슈머 그룹에서는 파티션 하나를 컨슈머 한 명이 독점하므로, 컨슈머가 파티션보다 많으면 나머지는 놉니다.",
      },
      {
        svg: draw(
          plain,
          [on, on, on],
          [0, 3].map(n => to(n, 0)).join("") +
            [1, 4].map(n => to(n, 1)).join("") +
            [2, 5].map(n => to(n, 2)).join(""),
          "share group: 같은 파티션을 여러 컨슈머가 함께 처리합니다"
        ),
        caption:
          "share group(KIP-932, Queues for Kafka)에서는 컨슈머가 파티션보다 많아도 같은 파티션의 레코드를 나눠 처리합니다.",
      },
      {
        svg: draw(
          [
            { cls: "cmp", tag: "ack" },
            { cls: "cmp", tag: "ack" },
            { cls: "box", tag: "처리 중" },
            { cls: "box", tag: "전달 2회" },
            { cls: "box" },
            { cls: "box" },
          ],
          [on, on, on],
          to(2, 2, "wire blue") + to(3, 0, "wire blue"),
          "레코드 단위 ack, 레코드마다 전달 횟수를 셉니다"
        ),
        caption:
          "ack 는 레코드 단위이고, 전달 횟수를 세어 계속 처리 못 하는 레코드는 따로 다룰 수 있습니다.",
      },
      {
        svg: draw(
          [
            { cls: "cmp", tag: "ack" },
            { cls: "cmp", tag: "ack" },
            { cls: "bluebox", tag: "RENEW: 잠금 연장" },
            { cls: "box" },
            { cls: "box" },
            { cls: "box" },
          ],
          [on, on, on],
          to(2, 2, "wire blue"),
          "4.2 의 RENEW ack: 오래 걸리는 레코드의 잠금을 연장합니다"
        ),
        caption:
          "4.2 에서 처리 시간이 긴 레코드의 잠금을 연장하는 RENEW ack 타입이 함께 들어갔습니다.",
      },
      {
        svg: draw(
          plain,
          [on, on, on],
          "",
          "4.1 preview → 4.2(2026-02-17) production-ready"
        ),
        caption:
          "병렬도를 얻는 대신 순서 보장을 포기하는 모델입니다. 파티션 순서가 필요하면 컨슈머 그룹을 씁니다.",
      },
    ];
  },
};
