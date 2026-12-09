import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const PARTITIONS = 3;
export const idleConsumers = (consumers: number, partitions: number) =>
  Math.max(0, consumers - partitions);

const PY = [50, 125, 200];
const CY = [14, 64, 114, 164, 214];
const hot = (c: string) => (c === "cmp" ? " hot" : "");

type C = { cls: string; tag?: string; to?: number };

function draw(cons: C[], extra: string, note: string): string {
  let g = "";
  PY.forEach((y, i) => {
    g += rect(300, y, 90, 44, "box", 6) + text(345, y + 27, "P" + i, "b");
  });
  cons.forEach((c, i) => {
    g += rect(40, CY[i], 120, 34, c.cls, 6);
    g += text(
      100,
      CY[i] + 22,
      "C" + (i + 1) + (c.tag ? " " + c.tag : ""),
      "b" + hot(c.cls)
    );
    if (c.to !== undefined)
      g += arrow(
        390,
        PY[c.to] + 22,
        162,
        CY[i] + 17,
        "wire " + (c.cls === "cmp" ? "hot" : "faint")
      );
  });
  return g + extra + text(340, 268, note, "b hot");
}

const three: C[] = [
  { cls: "cmp", to: 0 },
  { cls: "cmp", to: 1 },
  { cls: "cmp", to: 2 },
];
const five: C[] = [
  ...three,
  { cls: "off", tag: "(놂)" },
  { cls: "off", tag: "(놂)" },
];

export const viz: NetViz = {
  title: "컨슈머 그룹은 파티션을 나눠 맡고, 리밸런싱으로 다시 나눕니다",
  label:
    "같은 group.id 의 컨슈머가 파티션을 하나씩 맡고, 컨슈머가 파티션보다 많으면 노는 것과, 컨슈머 장애 때 classic, cooperative, KIP-848 리밸런싱이 어떻게 다른지 보여 주는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const dead = (cons: C[]): C[] =>
      cons.map((c, i) => (i === 2 ? { cls: "off", tag: "장애" } : c));
    return [
      {
        svg: draw(
          three,
          text(560, 80, "group billing", "b hot"),
          "파티션 하나는 그룹 안에서 컨슈머 한 명에게만 할당됩니다"
        ),
        caption:
          "같은 group.id 의 컨슈머들이 한 그룹이 되어 파티션을 나눠 맡습니다. 파티션 하나는 컨슈머 한 명에게만 갑니다.",
      },
      {
        svg: draw(
          five,
          "",
          "파티션 " +
            PARTITIONS +
            " < 컨슈머 5: " +
            idleConsumers(5, PARTITIONS) +
            "명은 놉니다"
        ),
        caption:
          "파티션이 3개인 토픽에 컨슈머를 5명 붙이면 2명은 놉니다. 병렬도의 상한은 파티션 수입니다.",
      },
      {
        svg: draw(
          five,
          rect(520, 100, 140, 70, "box", 6) +
            text(590, 128, "group search", "b") +
            text(590, 148, "독립 컨슈머", "sm mut") +
            arrow(520, 120, 392, PY[0] + 22, "wire blue dash") +
            arrow(520, 135, 392, PY[1] + 22, "wire blue dash") +
            arrow(520, 150, 392, PY[2] + 22, "wire blue dash"),
          "다른 그룹은 같은 토픽을 완전히 독립적으로 읽고 offset 도 따로 기록합니다"
        ),
        caption:
          "billing 과 search 처럼 다른 그룹은 서로 영향 없이 같은 토픽을 읽습니다. offset 도 그룹별로 따로 기록됩니다.",
      },
      {
        svg: draw(
          dead(five).map((c, i) =>
            i < 2 ? { cls: "box", tag: "멈춤", to: i } : i === 2 ? c : c
          ),
          "",
          "classic 리밸런싱: 다시 나누는 동안 그룹 전체가 멈추는 구간이 있습니다"
        ),
        caption:
          "컨슈머가 합류하거나 죽으면 파티션을 다시 나누는 리밸런싱이 일어납니다. 클래식 프로토콜에서는 그동안 그룹 전체가 멈춥니다.",
      },
      {
        svg: draw(
          [
            three[0],
            three[1],
            { cls: "off", tag: "장애" },
            { cls: "cmp", tag: "(P2 인수)", to: 2 },
            { cls: "off", tag: "(놂)" },
          ],
          "",
          "CooperativeStickyAssignor: 옮길 파티션만 옮기고 나머지는 그대로"
        ),
        caption:
          "partition.assignment.strategy 기본값 목록에 들어 있는 CooperativeStickyAssignor 는 바뀌지 않는 파티션은 그대로 두고 P2 만 새 컨슈머에게 넘깁니다.",
      },
      {
        svg: draw(
          [
            three[0],
            three[1],
            { cls: "off", tag: "장애" },
            { cls: "cmp", tag: "(P2 인수)", to: 2 },
            { cls: "off", tag: "(놂)" },
          ],
          rect(520, 100, 140, 70, "cmp", 6) +
            text(590, 128, "그룹 코디네이터", "b hot") +
            text(590, 148, "브로커가 할당 계산", "sm mut") +
            arrow(520, 135, 392, PY[1] + 22, "wire hot dash"),
          "KIP-848: 브로커가 할당을 계산하고 하트비트로 증분 진행 (4.0 GA)"
        ),
        caption:
          "새 프로토콜은 4.0 에서 GA 이고 브로커 쪽은 4.0 부터 기본으로 켜져 있습니다. 할당 계산은 브로커의 코디네이터가 맡습니다. 클라이언트는 group.protocol=consumer 로 선택해야 하며(기본 classic), 할당기는 group.remote.assignor(uniform, range)로 고릅니다.",
      },
    ];
  },
};
