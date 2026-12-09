import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const RF = 3;
export const quorum = (rf: number) => Math.floor(rf / 2) + 1;
/** 읽기와 쓰기 일관성 수준의 합이 RF 보다 크면 읽기 집합이 최신 쓰기 집합과 겹친다. */
export const overlaps = (w: number, r: number, rf: number) => w + r > rf;

type Rep = { v: string; cls: string; tag: string };
const RX = [70, 290, 510];
const idle: Rep = { v: "v1", cls: "box", tag: "" };

function draw(
  reps: Rep[],
  writes: number[],
  reads: number[],
  note: string,
  noteHot = true
): string {
  let g =
    rect(290, 16, 100, 32, "box", 6) +
    text(340, 37, "클라이언트", "b") +
    text(16, 24, "RF=3 복제본 3개", "h", "start");
  reps.forEach((r, i) => {
    g += rect(RX[i], 120, 100, 56, r.cls, 6);
    g += text(
      RX[i] + 50,
      144,
      "R" + (i + 1),
      "b" + (r.cls === "cmp" ? " hot" : "")
    );
    g += text(RX[i] + 50, 166, r.v, "mono b");
    if (r.tag) g += text(RX[i] + 50, 196, r.tag, "sm mut");
  });
  writes.forEach(i => (g += arrow(340, 50, RX[i] + 50, 118, "wire hot")));
  reads.forEach(i => (g += arrow(RX[i] + 56, 118, 346, 50, "wire blue")));
  return g + text(340, 244, note, noteHot ? "b hot" : "b");
}

const W2 = 2;
const R2 = 2;

export const viz: NetViz = {
  title: "쓰기 수준 + 읽기 수준이 복제 계수보다 크면 최신 값을 읽는다",
  label:
    "Cassandra 복제본 3개에서 QUORUM 쓰기와 QUORUM 읽기는 겹치고 ONE 쓰기와 ONE 읽기는 겹치지 않는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const q = quorum(RF);
    return [
      {
        svg: draw(
          [idle, idle, idle],
          [],
          [],
          "쿼럼 = ⌊" + RF + "/2⌋ + 1 = " + q,
          false
        ),
        caption:
          "복제 계수(RF)가 3 이면 복제본이 3개이고, 쿼럼(과반수)은 " +
          q +
          " 입니다.",
      },
      {
        svg: draw(
          [
            { v: "v2", cls: "cmp", tag: "ack" },
            { v: "v2", cls: "cmp", tag: "ack" },
            { v: "v1", cls: "off", tag: "아직 이전 값" },
          ],
          [0, 1, 2],
          [],
          "QUORUM 쓰기: " + q + "개가 확인하면 성공"
        ),
        caption:
          "v2 를 QUORUM 으로 쓰면 복제본 " +
          q +
          "개가 확인한 시점에 성공합니다. 나머지 하나는 아직 v1 일 수 있습니다.",
      },
      {
        svg: draw(
          [
            { v: "v2", cls: "box", tag: "" },
            { v: "v2", cls: "cmp", tag: "응답 v2 (최신)" },
            { v: "v1", cls: "box", tag: "응답 v1" },
          ],
          [],
          [1, 2],
          "쓰기 " +
            W2 +
            " + 읽기 " +
            R2 +
            " = " +
            (W2 + R2) +
            " > RF " +
            RF +
            ": 응답에 v2 가 반드시 끼어 있습니다"
        ),
        caption:
          "읽기도 QUORUM 이면 " +
          R2 +
          "개에 묻고, " +
          (W2 + R2) +
          " > " +
          RF +
          " 이라 v2 가 반드시 끼며, 값이 갈리면 타임스탬프가 최신인 v2 를 채택합니다.",
      },
      {
        svg: draw(
          [
            { v: "v2", cls: "cmp", tag: "ack" },
            { v: "v1", cls: "off", tag: "아직 이전 값" },
            { v: "v1", cls: "off", tag: "아직 이전 값" },
          ],
          [0, 1, 2],
          [],
          "ONE 쓰기: 1개만 확인하면 성공"
        ),
        caption:
          "같은 v2 를 ONE 으로 쓰면 복제본 하나만 확인해도 성공입니다. 나머지 둘은 아직 v1 입니다.",
      },
      {
        svg: draw(
          [
            { v: "v2", cls: "box", tag: "" },
            { v: "v1", cls: "box", tag: "" },
            { v: "v1", cls: "cmp", tag: "응답 v1 (이전 값)" },
          ],
          [],
          [2],
          "쓰기 1 + 읽기 1 = 2 ≤ RF " + RF + ": 이전 값을 읽을 수 있습니다"
        ),
        caption:
          "읽기를 ONE 으로 하면 R3 에만 물을 수도 있고, 그러면 이전 값 v1 이 돌아옵니다.",
      },
      {
        svg: draw(
          [idle, idle, idle],
          [],
          [],
          "W + R > RF 이면 최신 쓰기를 읽습니다",
          true
        ),
        caption:
          "로그 적재는 ONE, 잔액은 QUORUM 처럼 요청마다 고릅니다. 일관성과 지연을 맞바꿉니다.",
      },
    ];
  },
};
