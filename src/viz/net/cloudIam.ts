import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { card, chain, head, notes } from "./cloudKit.ts";

export const SCOPES = ["관리 그룹", "구독", "리소스 그룹", "리소스"];

const box = (x: number, y: number, w: number, label: string, cls = "box") =>
  rect(x, y, w, 40, cls, 6) + text(x + w / 2, y + 25, label, "b");

export const viz: NetViz = {
  title: "AWS, Azure, GCP 의 IAM 표현 방식",
  label:
    "AWS 는 JSON 정책과 AssumeRole, Azure 는 보안 주체와 역할 정의와 스코프로 이루어진 역할 할당, GCP 는 리소스 계층을 따라 내려오는 정책으로 권한을 정하는 방식",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("AWS: 기본은 거부") +
          box(40, 80, 110, "사용자") +
          box(530, 80, 110, "S3 버킷") +
          arrow(150, 100, 526, 100, "wire hot") +
          text(340, 90, "정책 없음 = 거부", "b hot") +
          notes(170, ["명시적으로 허용하지 않은 것은 기본적으로 거부됩니다"]),
        caption:
          "AWS IAM 은 JSON 정책 문서가 중심이고, 명시적으로 허용하지 않은 것은 기본적으로 거부합니다.",
      },
      {
        svg:
          head("AWS: 정책을 붙이는 두 자리") +
          card(40, 54, 150, 50, "cmp", "JSON 정책", [], "b hot") +
          box(40, 124, 110, "사용자") +
          card(490, 54, 150, 50, "cmp", "JSON 정책", [], "b hot") +
          box(530, 124, 110, "S3 버킷") +
          arrow(115, 104, 115, 122, "wire hot") +
          arrow(565, 104, 565, 122, "wire hot") +
          arrow(150, 144, 526, 144, "wire blue") +
          text(340, 136, "허용", "b blue") +
          notes(196, [
            "사용자, 그룹, 역할 같은 아이덴티티에 붙이면 identity-based",
            "S3 버킷 같은 리소스에 붙이면 resource-based",
          ]),
        caption:
          "정책은 아이덴티티에 붙이거나(identity-based) 리소스에 붙입니다(resource-based).",
      },
      {
        svg:
          head("AWS: 계정을 넘나드는 접근") +
          rect(20, 40, 220, 120, "panel", 8) +
          text(130, 60, "계정 A", "sm mut") +
          rect(440, 40, 220, 120, "panel", 8) +
          text(550, 60, "계정 B", "sm mut") +
          box(60, 90, 100, "사용자") +
          box(500, 90, 100, "역할", "cmp") +
          arrow(160, 110, 496, 110, "wire hot dash") +
          text(328, 102, "AssumeRole", "mono b hot") +
          notes(190, [
            "계정 간 접근은 역할을 맡는 방식(AssumeRole)이 기본 패턴입니다",
            "서비스가 서비스를 호출할 때도 역할이 쓰입니다",
          ]),
        caption:
          "역할은 사람이 아니라 권한 묶음입니다. 다른 계정의 사용자나 서비스가 이 역할을 맡아서 접근합니다.",
      },
      {
        svg:
          head("Azure: 역할 할당 = 세 요소") +
          card(20, 54, 150, 70, "box", "보안 주체", [
            "사용자 · 그룹",
            "서비스 주체 · 관리 ID",
          ]) +
          card(190, 54, 150, 70, "box", "역할 정의", ["어떤 권한 묶음인지"]) +
          card(360, 54, 150, 70, "box", "스코프", ["어느 층에 적용하는지"]) +
          arrow(510, 89, 540, 89, "wire hot") +
          card(540, 54, 120, 70, "cmp", "역할 할당", [], "b hot") +
          notes(160, [
            "스코프는 관리 그룹, 구독, 리소스 그룹, 리소스 중 어느 층이든 됩니다",
            "사용자와 그룹은 Entra ID 에서 옵니다",
          ]),
        caption:
          "Azure 는 보안 주체, 역할 정의, 스코프 세 요소로 역할 할당을 만듭니다.",
      },
      {
        svg:
          head("Azure: 상속과 합산") +
          text(340, 46, "구독 스코프에 역할 할당", "b hot") +
          chain(
            [
              { name: SCOPES[0] },
              { name: SCOPES[1], cls: "act", tcls: "b inv" },
              { name: SCOPES[2], cls: "cmp" },
              { name: SCOPES[3], cls: "cmp" },
            ],
            60,
            130,
            30
          ) +
          text(340, 140, "아래 층으로 상속", "sm mut") +
          notes(170, [
            "여러 할당이 겹치면 합산되는 가산 모델입니다",
            "deny assignment 가 걸리면 차단됩니다",
            "Entra ID 로 계정을 관리하면 입퇴사 처리가 클라우드 권한까지 이어집니다",
          ]),
        caption:
          "할당은 아래 층으로 상속되고 겹치면 합산됩니다. deny assignment 는 차단합니다.",
      },
      {
        svg:
          head("GCP: 계층을 따라 내려오는 정책") +
          text(340, 46, "조직에서 Network Admin 부여", "b hot") +
          chain(
            [
              { name: "조직", cls: "act", tcls: "b inv" },
              { name: "프로젝트", cls: "cmp" },
              { name: "리소스", cls: "cmp" },
            ],
            60,
            140,
            50
          ) +
          text(340, 140, "모든 프로젝트의 네트워크에 적용", "sm mut") +
          notes(
            170,
            [
              "한 리소스의 유효 정책 = 직접 붙은 정책 + 상위에서 상속된 정책의 합",
              "높은 곳에서 준 권한이 아래로 다 스며든다는 점을 의식해야 합니다",
            ],
            1
          ),
        caption:
          "정책이 리소스 계층을 따라 내려옵니다. 구조가 단순한 대신 위에서 준 권한이 아래로 다 스며듭니다.",
      },
      {
        svg:
          head("표현 방식 비교") +
          card(20, 50, 200, 100, "box", "AWS", [
            "JSON 정책 문서",
            "아이덴티티 또는 리소스에 부착",
            "계정 간은 AssumeRole",
          ]) +
          card(240, 50, 200, 100, "box", "Azure", [
            "보안 주체 + 역할 + 스코프",
            "아래로 상속, 합산",
            "deny assignment 로 차단",
          ]) +
          card(460, 50, 200, 100, "box", "GCP", [
            "계층을 따라 내려오는 정책",
            "유효 정책 = 직접 + 상속",
          ]) +
          notes(
            190,
            ["세 곳 모두 누가 무엇을 어디에 줄지 정하지만 표현이 다릅니다"],
            0
          ),
        caption:
          "정책 문서가 중심인 AWS, 할당이 중심인 Azure, 계층 상속이 중심인 GCP 입니다.",
      },
    ];
  },
};
