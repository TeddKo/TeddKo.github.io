import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { card, head, notes } from "./cloudKit.ts";

/** 신규 계정 크레딧(달러). AWS 는 가입 시 100 에 체험 보상 최대 100 을 더한다. */
export const CREDITS = { aws: 100 + 100, azure: 200, gcp: 300 };
/** Compute Engine 무료 e2-micro 가 적용되는 리전. */
export const FREE_E2_REGIONS = ["us-west1", "us-central1", "us-east1"];
export const e2Free = (region: string) => FREE_E2_REGIONS.includes(region);

export const viz: NetViz = {
  title: "프리티어: 크레딧, 상시 무료, 리전 조건",
  label:
    "AWS, Azure, GCP 신규 계정 크레딧과 상시 무료 범위, GCP e2-micro 무료가 미국 리전에서만 적용되고 서울에서는 안 되는 조건",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const regions = [...FREE_E2_REGIONS, "asia-northeast3"];
    return [
      {
        svg:
          head("신규 계정 크레딧") +
          card(16, 40, 210, 140, "box", "AWS  $" + CREDITS.aws, [
            "무료 플랜 가입 시 $100",
            "서비스를 써 보면 최대 $100 추가",
            "6개월 뒤 또는 크레딧",
            "소진 시 계정 닫힘",
          ]) +
          card(236, 40, 210, 140, "box", "Azure  $" + CREDITS.azure, [
            "30일 안에 사용",
          ]) +
          card(456, 40, 210, 140, "box", "GCP  $" + CREDITS.gcp, [
            "가입 후 90일",
          ]) +
          notes(210, ["조건이 세 곳 모두 다릅니다"]),
        caption:
          "AWS 는 총 $200(6개월 뒤 또는 소진 시 계정 닫힘), Azure 는 $200(30일), GCP 는 $300(90일)입니다.",
      },
      {
        svg:
          head("상시 무료 범위") +
          card(16, 40, 210, 150, "box", "AWS", [
            "30개 이상 서비스가",
            "월 사용 한도 내 무료",
          ]) +
          card(236, 40, 210, 150, "box", "Azure", [
            "12개월 동안 20개 이상",
            "서비스의 월 무료 분량",
            "65개 이상 서비스 상시 무료",
          ]) +
          card(456, 40, 210, 150, "box", "GCP", [
            "Compute Engine e2-micro 1대",
            "BigQuery 월 1 TiB 쿼리",
            "저장 10 GiB",
            "Cloud Run 월 200만 요청 등",
          ]),
        caption: "상시 무료 범위도 곳마다 다릅니다.",
      },
      {
        svg:
          head("GCP 무료 e2-micro 의 리전 조건") +
          regions
            .map(
              (r, i) =>
                rect(32 + i * 156, 60, 140, 44, e2Free(r) ? "cmp" : "off", 6) +
                text(
                  102 + i * 156,
                  87,
                  r,
                  "mono b" + (e2Free(r) ? " hot" : " mut")
                ) +
                text(
                  102 + i * 156,
                  124,
                  e2Free(r) ? "무료 적용" : "서울: 무료 아님",
                  "sm " + (e2Free(r) ? "" : "b")
                )
            )
            .join("") +
          notes(
            170,
            [
              "e2-micro 무료는 us-west1, us-central1, us-east1 에서만 적용됩니다",
              "Cloud Storage 무료 5 GB 도 미국 리전에 한정됩니다",
            ],
            0
          ),
        caption:
          "서울(asia-northeast3)에 올리면 무료 혜택을 못 받습니다. 학습용이라면 미국 리전을 쓰거나 처음부터 유료로 생각해야 합니다.",
      },
      {
        svg:
          head("AWS 무료 플랜의 끝") +
          card(30, 60, 150, 56, "box", "무료 플랜 가입", ["크레딧 지급"]) +
          arrow(180, 88, 266, 88, "wire") +
          card(266, 60, 150, 56, "box", "6개월 경과", ["또는 크레딧 소진"]) +
          arrow(416, 88, 500, 88, "wire hot") +
          card(500, 60, 150, 56, "off", "계정 닫힘", [], "b") +
          notes(
            160,
            [
              "방치해 둔 실습 계정이 그대로 남아 있을 거라고 기대하면 안 됩니다",
            ],
            0
          ),
        caption: "AWS 무료 플랜은 6개월 뒤 계정이 닫힙니다.",
      },
    ];
  },
};
