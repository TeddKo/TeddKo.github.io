import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { card, head, notes } from "./cloudKit.ts";

const box = (x: number, y: number, w: number, label: string, cls = "box") =>
  rect(x, y, w, 40, cls, 6) + text(x + w / 2, y + 25, label, "b");

export const viz: NetViz = {
  title: "Firebase 프로젝트는 Google Cloud 프로젝트입니다",
  label:
    "Firebase 프로젝트가 Google Cloud 프로젝트와 IAM 권한, 결제, 고유 식별자를 공유하고 같은 프로젝트 안에서 BigQuery 와 Cloud Run 으로 확장되며, 앱이 클라우드에 붙을 때는 백엔드 API 를 한 겹 두는 구조",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("Firebase 프로젝트를 만들면") +
          box(40, 70, 180, "Firebase 프로젝트") +
          arrow(220, 90, 330, 90, "wire hot") +
          text(275, 80, "뒤에서 생성", "sm mut") +
          box(334, 70, 220, "Google Cloud 프로젝트", "cmp") +
          notes(160, ["별개의 서비스가 아니라 Google Cloud 프로젝트입니다"], 0),
        caption:
          "새 Firebase 프로젝트를 만들면 뒤에서 Google Cloud 프로젝트가 만들어집니다.",
      },
      {
        svg:
          head("둘이 공유하는 것") +
          box(30, 50, 150, "Firebase") +
          box(500, 50, 150, "Google Cloud") +
          ["IAM 권한", "결제", "고유 식별자"]
            .map(
              (t, i) =>
                arrow(180, 70 + i * 40, 496, 70 + i * 40, "wire blue") +
                text(338, 62 + i * 40, t, "b blue")
            )
            .join("") +
          notes(190, [
            "팀원 권한과 요금 알림은 Google Cloud 쪽에서 관리하게 됩니다",
          ]),
        caption:
          "IAM 권한, 결제, 고유 식별자를 둘이 공유합니다. 팀원 권한과 요금 알림은 Google Cloud 쪽에서 관리합니다.",
      },
      {
        svg:
          head("한쪽을 지우면") +
          box(40, 70, 180, "Firebase 프로젝트", "off") +
          box(334, 70, 220, "Google Cloud 프로젝트", "off") +
          text(277, 94, "함께 삭제", "b hot") +
          notes(160, ["한쪽을 지우면 다른 쪽도 지워집니다"], 0),
        caption:
          "Firebase 프로젝트를 지우면 Google Cloud 프로젝트도 함께 지워집니다.",
      },
      {
        svg:
          head("같은 프로젝트 안에서 확장") +
          rect(20, 36, 640, 150, "panel", 8) +
          text(340, 56, "프로젝트 하나", "sm mut") +
          card(40, 76, 170, 56, "box", "Firestore", ["Cloud Storage"]) +
          arrow(210, 104, 280, 104, "wire blue") +
          card(280, 76, 150, 56, "cmp", "BigQuery", ["데이터 분석"]) +
          card(470, 76, 170, 56, "cmp", "Cloud Run", ["별도 백엔드"]) +
          notes(214, [
            "데이터를 BigQuery 로 보내 분석하고 Cloud Run 에 백엔드를 올립니다",
          ]),
        caption:
          "앱이 커지면 Firestore 와 Cloud Storage 의 데이터를 BigQuery 로 보내 분석하고, Cloud Run 에 백엔드를 올려 같은 프로젝트에서 확장합니다.",
      },
      {
        svg:
          head("앱이 클라우드에 붙을 때") +
          box(30, 70, 100, "앱") +
          arrow(130, 90, 230, 90, "wire hot") +
          box(234, 70, 130, "백엔드 API", "cmp") +
          arrow(364, 90, 440, 90, "wire hot") +
          box(444, 70, 200, "클라우드 리소스") +
          arrow(80, 112, 544, 128, "wire dash") +
          text(
            300,
            146,
            "직접 접근은 키 관리와 권한 설계가 더 위험",
            "sm mut"
          ) +
          notes(190, [
            "SDK 지원 정도를 따져 보되 API 를 한 겹 두는 쪽이 덜 위험합니다",
          ]),
        caption:
          "AWS 나 Azure 에서는 SDK 지원을 따져 보되, 앱이 리소스에 직접 붙는 대신 백엔드 API 를 한 겹 두는 쪽이 키 관리와 권한 설계에서 덜 위험합니다.",
      },
    ];
  },
};
