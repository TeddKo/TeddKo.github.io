import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type N = { cls: string; tag?: string };
const idle: N = { cls: "box" };

function draw(
  app: N,
  inT: N,
  outT: N,
  off: N,
  arrows: string,
  note: string,
  extra = ""
): string {
  const node = (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    n: N
  ) =>
    rect(x, y, w, h, n.cls, 6) +
    text(
      x + w / 2,
      y + h / 2 + 4,
      label,
      "b" + (n.cls === "cmp" ? " hot" : "")
    ) +
    (n.tag ? text(x + w / 2, y + h + 16, n.tag, "sm mut") : "");
  return (
    extra +
    node(30, 80, 120, 56, "orders 토픽", inT) +
    node(280, 80, 120, 56, "처리 앱", app) +
    node(530, 80, 120, 56, "invoices 토픽", outT) +
    node(280, 190, 120, 40, "offset 커밋", off) +
    arrows +
    text(340, 268, note, "b hot")
  );
}

const read = arrow(152, 108, 278, 108, "wire hot");
const write = arrow(402, 108, 528, 108, "wire hot");
const commit = arrow(372, 138, 372, 188, "wire blue");
const box = (cls: string) => rect(14, 50, 652, 210, cls, 10);

export const viz: NetViz = {
  title: "offset 커밋 시점이 전달 보장을 정합니다",
  label:
    "처리 전 커밋은 유실, 처리 후 커밋은 중복, 출력과 offset 을 한 트랜잭션으로 묶으면 exactly-once 가 되고 외부 DB 는 트랜잭션 밖인 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          { cls: "off", tag: "처리 전에 죽음" },
          idle,
          { cls: "box", tag: "출력 없음" },
          { cls: "cmp", tag: "① 먼저 커밋" },
          read + commit,
          "at-most-once: 처리 전에 커밋 → 죽으면 레코드를 잃습니다"
        ),
        caption:
          "처리 전에 offset 을 커밋하면 중간에 죽어도 그 레코드는 다시 오지 않습니다. 유실될 수 있고 중복은 없습니다.",
      },
      {
        svg: draw(
          { cls: "off", tag: "커밋 전에 죽음" },
          idle,
          { cls: "cmp", tag: "② 출력 완료" },
          { cls: "box", tag: "커밋 안 됨" },
          read + write,
          "at-least-once: 처리 후 커밋 → 죽으면 다시 받아 중복됩니다"
        ),
        caption:
          "처리 후에 커밋하면 유실은 없지만, 처리를 마치고 커밋 전에 죽으면 같은 레코드를 다시 받아 중복 출력이 생깁니다. 이쪽이 기본 성향입니다.",
      },
      {
        svg: draw(
          { cls: "cmp", tag: "transactional.id" },
          idle,
          idle,
          idle,
          read + write + commit,
          "exactly-once: 읽기-처리-쓰기-커밋을 하나의 트랜잭션으로 묶습니다",
          box("soft") + text(34, 70, "트랜잭션", "sm hot", "start")
        ),
        caption:
          "프로듀서에 transactional.id 를 주고, 컨슈머는 isolation.level=read_committed(기본 read_uncommitted)와 enable.auto.commit=false 로 둡니다.",
      },
      {
        svg: draw(
          { cls: "cmp" },
          idle,
          { cls: "cmp", tag: "read_committed 에 보임" },
          { cls: "cmp", tag: "sendOffsetsToTransaction" },
          read + write + commit,
          "commitTransaction: 출력 레코드와 offset 이 함께 확정됩니다",
          box("soft") + text(34, 70, "트랜잭션 commit", "sm hot", "start")
        ),
        caption:
          "offset 이 출력 레코드와 같은 트랜잭션에 들어가므로 둘이 함께 확정되고, 중복 출력이 생기지 않습니다.",
      },
      {
        svg: draw(
          { cls: "box", tag: "abortTransaction" },
          idle,
          { cls: "off", tag: "read_committed 에 안 보임" },
          { cls: "off", tag: "offset 도 취소" },
          read,
          "abort: 출력과 offset 이 함께 취소되어 마지막 커밋 offset 부터 다시 처리합니다",
          box("soft") + text(34, 70, "트랜잭션 abort", "sm mut", "start")
        ),
        caption:
          "실패하면 둘이 함께 취소됩니다. 복구 불가능한 ProducerFencedException 은 abort 가 아니라 프로듀서를 닫아야 합니다.",
      },
      {
        svg: draw(
          { cls: "cmp" },
          idle,
          { cls: "cmp" },
          { cls: "cmp" },
          read + write + commit + arrow(380, 138, 560, 200, "wire blue dash"),
          "범위는 Kafka 안: 외부 DB 갱신이나 HTTP 호출은 트랜잭션 밖입니다",
          box("soft") +
            text(34, 70, "Kafka 트랜잭션", "sm hot", "start") +
            rect(500, 200, 140, 40, "off", 6) +
            text(570, 224, "외부 DB / HTTP", "b")
        ),
        caption:
          "exactly-once 의 범위는 Kafka 안의 읽기-처리-쓰기입니다. 외부 시스템에는 멱등한 쓰기나 아웃박스 패턴이 필요합니다.",
      },
    ];
  },
};
