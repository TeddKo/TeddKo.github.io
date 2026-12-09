import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

/** 플러그인 하나를 올리다 연쇄로 번지는 단계. */
export const CHAIN = [
  "보안 권고",
  "플러그인 업그레이드",
  "코어 최소 버전 상승",
  "Java 업그레이드",
  "관리 안 되는 플러그인",
] as const;

const frame = (t: string) =>
  rect(16, 12, 648, 216, "panel", 8) + text(32, 32, t, "h", "start");

function web(): string {
  let g = frame("기능은 거의 전부 플러그인");
  g += rect(270, 90, 140, 56, "cmp", 6) + text(340, 123, "Jenkins 코어", "b");
  const P: [string, number, number][] = [
    ["Git", 80, 50],
    ["Docker", 80, 150],
    ["Kubernetes", 500, 50],
    ["알림", 500, 150],
    ["리포트", 290, 150],
  ];
  P.forEach(([n, x, y]) => {
    g += rect(x, y, 100, 34, "box", 6) + text(x + 50, y + 22, n, "sm b");
    g += arrow(
      x + 50,
      y + (y < 100 ? 34 : 0),
      340,
      y < 100 ? 90 : 146,
      "wire faint"
    );
  });
  return (
    g +
    text(
      340,
      212,
      "서로 의존해서 하나를 설치하면 의존 플러그인이 딸려 옵니다",
      "b hot"
    )
  );
}

function chain(n: number): string {
  let g = frame("올리다 보면 이렇게 번집니다");
  CHAIN.forEach((c, i) => {
    const x = 36 + i * 124;
    const on = i < n;
    const last = i === CHAIN.length - 1 && on;
    g += rect(x, 72, 112, 70, on ? (last ? "cmp" : "box") : "off", 6);
    g += text(x + 56, 102, c.split(" ")[0], "b sm" + (last ? " hot" : ""));
    g += text(
      x + 56,
      122,
      c.split(" ").slice(1).join(" "),
      "b sm" + (last ? " hot" : "")
    );
    if (i > 0)
      g += arrow(x - 12, 107, x - 2, 107, on ? "wire hot" : "wire faint");
  });
  return (
    g +
    text(
      340,
      192,
      n === 5
        ? "업그레이드를 미루다 한 번에 하려면 사고가 납니다"
        : "update center 는 기본 24시간마다 확인, 적용엔 재시작",
      "b" + (n === 5 ? " hot" : "")
    )
  );
}

function cure(): string {
  let g = frame("부담을 줄이는 방법");
  g +=
    rect(36, 56, 292, 84, "cmp", 6) +
    text(182, 90, "플러그인 수를 줄입니다", "b") +
    text(182, 112, "의존과 업그레이드 대상이 같이 줆", "sm mut");
  g +=
    rect(352, 56, 292, 84, "cmp", 6) +
    text(498, 90, "staging 인스턴스에서 먼저", "b") +
    text(498, 112, "업그레이드 전에 돌려 봅니다", "sm mut");
  return g + text(340, 190, "Jenkins 는 설치보다 운영이 일입니다", "b hot");
}

function casc(): string {
  let g = frame("Configuration as Code(JCasC)");
  g +=
    rect(36, 54, 188, 90, "box", 6) +
    text(130, 82, "YAML 파일", "b") +
    text(130, 102, "시스템 메시지, 보안,", "sm mut") +
    text(130, 118, "도구 경로, credentials", "sm mut");
  g += arrow(226, 99, 266, 99, "wire hot");
  g +=
    rect(268, 54, 148, 90, "cmp", 6) +
    text(342, 82, "CASC_JENKINS_", "mono sm b") +
    text(342, 98, "CONFIG", "mono sm b") +
    text(342, 120, "파일, 폴더, URL", "sm mut");
  g += arrow(418, 99, 458, 99, "wire hot");
  g +=
    rect(460, 54, 184, 90, "box", 6) +
    text(552, 82, "controller", "b") +
    text(552, 104, "시작할 때 읽음", "sm mut");
  g += text(130, 170, "저장소에서 관리", "sm mut");
  g += text(342, 170, "폴더는 .yml .yaml 재귀 탐색", "sm mut");
  return (
    g +
    text(
      340,
      206,
      "여러 파일이 같은 값을 정의해 충돌하면 오류가 납니다",
      "sm b"
    )
  );
}

function rebuild(): string {
  let g = frame("controller 가 망가져도");
  g +=
    rect(36, 56, 190, 70, "off", 6) +
    text(131, 84, "controller 장애", "b") +
    text(131, 106, "Jenkins Home 손실", "sm mut");
  g += arrow(228, 91, 268, 91, "wire hot");
  g +=
    rect(270, 56, 190, 70, "cmp", 6) +
    text(365, 84, "YAML 재적용", "b hot") +
    text(365, 106, "저장소의 설정 파일", "sm mut");
  g += arrow(462, 91, 502, 91, "wire hot");
  g += rect(504, 56, 140, 70, "box", 6) + text(574, 96, "설정 복구", "b");
  return (
    g + text(340, 176, "Jenkins Home 에 기대는 정도가 많이 줄어듭니다", "b hot")
  );
}

export const viz: NetViz = {
  title: "플러그인 유지보수 연쇄와 JCasC",
  label:
    "플러그인 의존이 쌓이다 보안 권고에서 코어와 Java 업그레이드로 번지는 연쇄, 부담을 줄이는 방법, JCasC 로 controller 설정을 코드로 관리하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: web(),
        caption:
          "Git, Docker, Kubernetes, 알림, 리포트 거의 모든 기능이 플러그인이고 서로 의존합니다. 문서에도 암묵적 의존이 시간이 갈수록 쌓인다고 나옵니다.",
      },
      {
        svg: chain(3),
        caption:
          "update center 는 기본적으로 24시간마다 업데이트를 확인하고 적용에는 재시작이 필요합니다. 보안 권고가 올라오면 플러그인을 올리고, 그러다 코어 최소 버전이 올라갑니다.",
      },
      {
        svg: chain(5),
        caption:
          "코어를 올리려니 Java 를 올려야 하고, 그 사이 쓰던 플러그인 하나가 더 이상 관리되지 않습니다. 업그레이드를 미루다 한 번에 하면 사고가 납니다.",
      },
      {
        svg: cure(),
        caption:
          "플러그인 수를 줄이고 업그레이드 전에 staging 인스턴스에서 먼저 돌려 보는 것이 제일 효과가 큽니다.",
      },
      {
        svg: casc(),
        caption:
          "JCasC 플러그인은 controller 설정을 YAML 로 만듭니다. CASC_JENKINS_CONFIG 환경 변수에 파일, 폴더, URL 을 쉼표로 이어 지정하면 시작할 때 읽습니다.",
      },
      {
        svg: rebuild(),
        caption:
          "설정을 저장소에 두면 controller 가 망가져도 다시 올릴 수 있어서 Jenkins Home 의존도가 많이 줄어듭니다.",
      },
    ];
  },
};
