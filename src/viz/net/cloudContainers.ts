import { arrow, type NetViz, type Scene } from "./svg.ts";
import { card, head, notes } from "./cloudKit.ts";

export const viz: NetViz = {
  title: "컨테이너 이미지는 이식되고 실행 모델은 갈립니다",
  label:
    "Docker 이미지를 ECR, ACR, Artifact Registry 어디로든 올리고 EKS, AKS, GKE 쿠버네티스나 ECS, Container Apps, Cloud Run 으로 굴리며, 이미지와 쿠버네티스 매니페스트까지만 이식되는 구조",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const reg = (cls = "box") =>
      card(40, 50, 140, 60, cls, "Docker 이미지") +
      arrow(180, 80, 250, 80, "wire blue") +
      card(250, 36, 400, 90, "box", "레지스트리", [
        "ECR  ·  ACR  ·  Artifact Registry",
      ]);
    return [
      {
        svg:
          head("이미지를 만드는 부분은 같습니다") +
          reg("cmp") +
          notes(170, ["이미지는 어느 클라우드의 레지스트리로든 올라갑니다"]),
        caption:
          "Docker 로 만든 이미지는 ECR, ACR, Artifact Registry 어디로든 올라갑니다.",
      },
      {
        svg:
          head("쿠버네티스를 직접 쓰는 길") +
          card(40, 50, 150, 60, "box", "이미지 + 매니페스트") +
          arrow(190, 80, 270, 80, "wire hot") +
          card(270, 50, 110, 60, "cmp", "EKS") +
          card(390, 50, 110, 60, "cmp", "AKS") +
          card(510, 50, 110, 60, "cmp", "GKE") +
          notes(160, ["쿠버네티스 글의 개념이 그대로 적용됩니다"]),
        caption: "EKS, AKS, GKE 어디서든 쿠버네티스 개념이 그대로 적용됩니다.",
      },
      {
        svg:
          head("컨테이너만 올리는 길") +
          card(40, 50, 150, 60, "box", "컨테이너 이미지") +
          arrow(190, 80, 270, 80, "wire hot") +
          card(270, 50, 110, 60, "cmp", "ECS") +
          card(390, 50, 110, 60, "cmp", "Container Apps") +
          card(510, 50, 110, 60, "cmp", "Cloud Run") +
          notes(
            160,
            [
              "클러스터 운영이 부담스러울 때 고릅니다",
              "클라우드마다 모델이 달라 이식성이 쿠버네티스보다 낮습니다",
            ],
            1
          ),
        caption:
          "클러스터 운영이 부담스러우면 이 길입니다. 클라우드마다 모델이 달라 이식성이 쿠버네티스보다 낮습니다.",
      },
      {
        svg:
          head("무엇까지 옮길 수 있나") +
          card(
            30,
            50,
            190,
            80,
            "cmp",
            "컨테이너 이미지",
            ["이식 가능"],
            "b hot"
          ) +
          card(
            245,
            50,
            190,
            80,
            "cmp",
            "쿠버네티스 매니페스트",
            ["이식 가능"],
            "b hot"
          ) +
          card(460, 50, 190, 80, "off", "관리형 실행 모델", [
            "클라우드마다 다름",
          ]) +
          notes(
            170,
            [
              "락인을 줄이려면 이미지와 매니페스트까지만 이식 가능하다고 보는 게 현실적입니다",
            ],
            0
          ),
        caption:
          "락인을 줄이고 싶다면 이식 가능한 범위를 이미지와 쿠버네티스 매니페스트까지로 잡습니다.",
      },
    ];
  },
};
