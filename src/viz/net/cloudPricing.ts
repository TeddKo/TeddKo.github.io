import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { card, head, notes } from "./cloudKit.ts";

/** GCP sustained use discount 가 적용되는 머신 시리즈. E2 는 목록에 없다. */
export const SUD_SERIES = ["N1", "N2", "N2D", "C2", "M1", "M2"];
export const sudApplies = (series: string) => SUD_SERIES.includes(series);

const MODELS: [string, string[]][] = [
  ["온디맨드", ["쓴 만큼 냅니다", "약정 없음", "가장 비싸고 자유"]],
  ["약정 할인", ["사용량이나 금액을", "기간 약정"]],
  ["자동 할인", ["약정 없이 한 달", "사용량에 따라 할인", "(GCP)"]],
  ["스팟 계열", ["남는 용량을 싸게", "회수될 수 있음"]],
];

const overview = (hot: number) =>
  head("요금 모델의 뼈대") +
  MODELS.map(([t, l], i) =>
    card(
      22 + i * 162,
      50,
      150,
      100,
      i === hot ? "cmp" : "box",
      t,
      l,
      i === hot ? "b hot" : "b"
    )
  ).join("");

export const viz: NetViz = {
  title: "클라우드 요금 모델과 나가는 트래픽",
  label:
    "온디맨드, 약정 할인, GCP 사용 시간 자동 할인, 스팟 인스턴스 요금 모델과 egress 트래픽 요금의 구조",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    const chips = [...SUD_SERIES, "E2"];
    return [
      {
        svg:
          overview(0) +
          notes(190, ["단가는 가격표와 리전에 따라 달라서 구조만 봅니다"]),
        caption:
          "온디맨드는 쓴 만큼 냅니다. 약정이 없어서 가장 비싸고 가장 자유롭습니다.",
      },
      {
        svg:
          head("약정 할인: 시간당 약정과 리소스 고정") +
          card(16, 40, 210, 150, "box", "AWS", [
            "Savings Plans",
            "시간당 사용량, 1년·3년",
            "Compute 는 패밀리·크기·리전",
            "무관, EC2·Fargate·Lambda",
          ]) +
          card(236, 40, 210, 150, "box", "Azure", [
            "savings plan: 시간당 금액",
            "reservation: 리소스·크기·",
            "리전 고정, 할인폭 더 큼",
            "사용량이 안정적일 때",
          ]) +
          card(456, 40, 210, 150, "box", "GCP", [
            "committed use discount",
            "지출 기반",
            "리소스 기반",
            "(Compute Engine 에만)",
          ]),
        caption:
          "세 곳 모두 약정으로 깎아 줍니다. Azure 는 시간당 금액만 약정하는 savings plan 보다 리소스를 고정하는 reservation 의 할인폭이 더 큽니다.",
      },
      {
        svg:
          head("GCP sustained use discount: 적용 대상 시리즈") +
          chips
            .map(
              (c, i) =>
                rect(
                  53 + i * 84,
                  70,
                  70,
                  40,
                  sudApplies(c) ? "cmp" : "off",
                  6
                ) +
                text(
                  88 + i * 84,
                  95,
                  c,
                  "mono b" + (sudApplies(c) ? " hot" : " mut")
                )
            )
            .join("") +
          text(53 + 2.5 * 84 + 35, 134, "할인 적용", "sm mut") +
          text(53 + 6 * 84 + 35, 134, "목록에 없음", "sm b") +
          notes(
            170,
            [
              "약정 없이 한 달 사용량에 따라 붙지만 문서가 대상 시리즈를 한정합니다",
              "GCP 는 쓰면 자동으로 깎아 준다는 말만 믿고 E2 를 쓰면 기대와 다릅니다",
            ],
            1
          ),
        caption: "N1, N2, N2D, C2, M1, M2 가 대상이고 E2 는 목록에 없습니다.",
      },
      {
        svg:
          head("스팟 계열: 세 곳 모두 제공") +
          ["AWS", "Azure", "GCP"]
            .map((c, i) => card(40 + i * 210, 40, 180, 40, "box", c))
            .join("") +
          card(
            110,
            100,
            460,
            50,
            "cmp",
            "남는 용량을 싸게, 대신 회수될 수 있습니다",
            [],
            "b hot"
          ) +
          arrow(340, 80, 340, 98, "wire") +
          notes(190, ["중단돼도 괜찮은 배치 작업이나 CI 워커에 맞습니다"]),
        caption:
          "싼 대신 회수될 수 있어서, 중단돼도 괜찮은 배치 작업이나 CI 워커에 맞습니다.",
      },
      {
        svg:
          head("나가는 트래픽(egress)") +
          card(24, 80, 160, 60, "box", "내 서비스", ["리전 A"]) +
          ["인터넷", "다른 리전", "다른 클라우드"]
            .map(
              (t, i) =>
                arrow(184, 110, 440, 62 + i * 48, "wire hot") +
                card(444, 44 + i * 48, 200, 36, "box", t)
            )
            .join("") +
          text(312, 200, "나가는 트래픽에 요금", "b hot") +
          notes(222, [
            "가격표에서 가장 늦게 보이지만 서비스가 커질수록 눈에 띕니다",
          ]),
        caption:
          "인터넷으로 나가거나 리전과 클라우드를 넘나드는 트래픽에는 요금이 붙습니다. 멀티 클라우드는 데이터 흐름부터 그려 봐야 합니다.",
      },
    ];
  },
};
