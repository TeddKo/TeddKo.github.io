import { head, chain, notes } from "./cloudKit.ts";
import { text, type NetViz, type Scene } from "./svg.ts";

export const LEVELS = {
  aws: ["Organizations", "OU", "계정"],
  azure: ["Entra 테넌트", "루트 관리 그룹", "관리 그룹", "구독", "리소스 그룹"],
  gcp: ["조직", "폴더", "프로젝트"],
};
/** Azure 관리 그룹이 중첩될 수 있는 최대 깊이. */
export const MG_DEPTH = 6;

const hot = "cmp";

function compare(): string {
  const cols = [230, 400, 570];
  const names = ["AWS", "Azure", "Google Cloud"];
  let g = head("세 클라우드의 계층 비교");
  names.forEach((n, i) => (g += text(cols[i], 62, n, "b")));
  const rows: [string, string[], number][] = [
    ["최상단", ["Organizations", "Entra 테넌트", "조직"], 98],
    [
      "리소스를 묶는 단위",
      ["계정 (OU 로 묶음)", "구독, 리소스 그룹", "프로젝트 (폴더 선택)"],
      138,
    ],
  ];
  rows.forEach(([label, cells, y]) => {
    g += text(16, y, label, "sm mut", "start");
    cells.forEach((c, i) => (g += text(cols[i], y, c, "b")));
  });
  return (
    g + notes(190, ["계층은 나중에 바꾸기 어려워서 처음에 정해야 합니다"], 0)
  );
}

export const viz: NetViz = {
  title: "AWS, Azure, Google Cloud 가 리소스를 묶는 계층",
  label:
    "AWS 는 Organizations 아래 OU 와 계정, Azure 는 Entra 테넌트 아래 관리 그룹과 구독과 리소스 그룹, Google Cloud 는 조직 아래 폴더와 프로젝트로 리소스를 묶는 계층",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const { aws, azure, gcp } = LEVELS;
    return [
      {
        svg:
          head("AWS") +
          chain(
            [
              { name: aws[0], sub: "조직 정책(SCP)" },
              { name: aws[1], sub: "계정 묶음" },
              { name: aws[2], sub: "격리 기본 단위", cls: hot },
            ],
            50,
            150,
            60
          ) +
          notes(150, [
            "계정이 권한, 보안, 비용, 워크로드의 자연스러운 경계입니다",
            "운영과 개발을 계정으로 나누는 멀티 계정 구성을 권합니다",
            "계정은 OU 로 묶고 그 위에 SCP 같은 조직 정책을 겁니다",
          ]),
        caption:
          "AWS Organizations 문서 기준 격리의 기본 단위는 계정입니다. 계정을 OU 로 묶고 그 위에 SCP 를 겁니다.",
      },
      {
        svg:
          head("Azure") +
          chain(
            [
              { name: azure[0], sub: "최상단", cls: hot },
              { name: azure[1], sub: "ID = 테넌트 ID" },
              { name: azure[2], sub: "최대 " + MG_DEPTH + "단계" },
              { name: azure[3] },
              { name: azure[4] },
            ],
            50,
            108,
            22
          ) +
          notes(150, [
            "테넌트마다 루트 관리 그룹이 하나이고 ID 가 테넌트 ID 와 같습니다",
            "관리 그룹은 최대 " + MG_DEPTH + "단계 깊이까지 중첩됩니다",
            "모든 구독은 같은 Entra 테넌트를 신뢰합니다. 디렉터리와 계층이 한 몸입니다",
          ]),
        caption:
          "Azure 는 Entra 테넌트가 최상단입니다. 모든 구독이 같은 테넌트를 신뢰하니 사용자 디렉터리와 리소스 계층이 한 몸입니다.",
      },
      {
        svg:
          head("Google Cloud") +
          chain(
            [
              { name: gcp[0] },
              { name: gcp[1], sub: "선택 사항" },
              { name: gcp[2], sub: "서비스 리소스를 담는 단위", cls: hot },
            ],
            50,
            170,
            40
          ) +
          notes(150, [
            "프로젝트가 서비스 리소스를 담는 단위입니다. 폴더는 선택 사항입니다",
            "프로젝트의 소유자가 회사를 떠나도 프로젝트는 조직에 남아 있습니다",
          ]),
        caption:
          "GCP 는 조직, 폴더, 프로젝트입니다. 소유자가 떠나도 프로젝트는 조직에 남습니다.",
      },
      {
        svg: compare(),
        caption:
          "이름은 달라도 모두 위에서 아래로 내려가는 계층입니다. 어디서 격리하는지가 다릅니다.",
      },
    ];
  },
};
