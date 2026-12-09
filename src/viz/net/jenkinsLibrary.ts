import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const LIB_DIRS = [
  { dir: "vars/", role: "파일 이름이 그대로 전역 step" },
  { dir: "src/", role: "Groovy 클래스" },
  { dir: "resources/", role: "JSON 같은 비 Groovy 파일" },
] as const;
export const BRANCHES = [
  { name: "main", jenkinsfile: true },
  { name: "feature/login", jenkinsfile: true },
  { name: "docs/draft", jenkinsfile: false },
] as const;

const frame = (t: string) =>
  rect(16, 12, 648, 216, "panel", 8) + text(32, 32, t, "h", "start");

function copies(): string {
  let g = frame("파이프라인 job 이 늘어납니다");
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * 208;
    g +=
      rect(x, 50, 188, 130, "box", 6) +
      text(x + 94, 72, "Jenkinsfile " + (i + 1), "b sm");
    g +=
      rect(x + 14, 84, 160, 22, "off", 4) +
      text(x + 94, 99, "Gradle 호출", "sm mono");
    g +=
      rect(x + 14, 112, 160, 22, "off", 4) +
      text(x + 94, 127, "테스트 리포트 수집", "sm mono");
    g +=
      rect(x + 14, 140, 160, 22, "off", 4) +
      text(x + 94, 155, "알림", "sm mono");
  }
  return (
    g + text(340, 206, "열 개, 스무 개로 늘면 같은 코드가 복사됩니다", "b hot")
  );
}

function lib(): string {
  let g = frame("shared library 저장소");
  LIB_DIRS.forEach((d, i) => {
    const y = 48 + i * 52;
    g += rect(36, y, 160, 40, "cmp", 6) + text(116, y + 26, d.dir, "mono b");
    g += arrow(198, y + 20, 238, y + 20, "wire hot");
    g += rect(240, y, 404, 40, "box", 6) + text(442, y + 26, d.role, "sm");
  });
  return g + text(340, 216, "공통 코드를 따로 저장소로 뺍니다", "b hot");
}

function use(): string {
  let g = frame("선언하고 호출");
  g +=
    rect(36, 48, 608, 42, "cmp", 6) +
    text(52, 74, "@Library('my-shared-library@main') _", "mono b", "start");
  g += text(380, 74, "@ 뒤에 버전 고정", "sm hot", "start");
  g +=
    rect(36, 112, 288, 76, "box", 6) +
    text(180, 138, "buildAndroid()", "mono b") +
    text(180, 160, "vars/ 의 step 하나", "sm mut");
  g += arrow(326, 150, 366, 150, "wire hot");
  g +=
    rect(368, 112, 276, 76, "box", 6) +
    text(506, 134, "Gradle 호출", "sm") +
    text(506, 152, "테스트 리포트 수집", "sm") +
    text(506, 170, "알림", "sm");
  return g;
}

function scan(): string {
  let g = frame("Multibranch Pipeline 이 저장소를 스캔");
  g += rect(36, 56, 150, 120, "box", 6) + text(111, 122, "저장소 스캔", "b");
  BRANCHES.forEach((b, i) => {
    const y = 52 + i * 52;
    g +=
      rect(236, y, 190, 40, b.jenkinsfile ? "box" : "off", 6) +
      text(331, y + 25, b.name, "mono sm b");
    g += arrow(
      188,
      116,
      234,
      y + 20,
      b.jenkinsfile ? "wire hot" : "wire dash faint"
    );
    g += rect(470, y, 174, 40, b.jenkinsfile ? "cmp" : "off", 6);
    g += text(
      557,
      y + 25,
      b.jenkinsfile ? "job 자동 생성" : "Jenkinsfile 없음: job 없음",
      "sm" + (b.jenkinsfile ? " b hot" : " mut")
    );
    if (b.jenkinsfile) g += arrow(428, y + 20, 468, y + 20, "wire hot");
  });
  return g + text(340, 216, "브랜치마다 다른 Jenkinsfile 을 써도 됩니다", "b");
}

function pr(): string {
  let g = frame("PR 검증과 스캔 주기");
  g +=
    rect(36, 48, 292, 78, "box", 6) +
    text(182, 72, "Branch Source 플러그인 필요", "b sm");
  g +=
    text(182, 94, "GitHub · Bitbucket · GitLab · Gitea", "sm mut") +
    text(182, 112, "PR 검증 job 을 만듦", "sm mut");
  g +=
    rect(352, 48, 292, 78, "cmp", 6) +
    text(498, 72, "CHANGE_ID", "mono b hot") +
    text(498, 94, "PR 번호를 담은 변수", "sm");
  g += arrow(330, 87, 350, 87, "wire hot");
  g +=
    rect(36, 142, 608, 62, "box", 6) +
    text(340, 168, "브랜치 추가와 삭제를 자동 반영하려면", "sm") +
    text(340, 188, "주기적 스캔을 켭니다", "b sm hot");
  return g;
}

export const viz: NetViz = {
  title: "shared library 와 Multibranch Pipeline",
  label:
    "복사된 파이프라인 코드를 shared library 의 vars, src, resources 로 빼고 Multibranch 가 Jenkinsfile 있는 브랜치마다 job 을 만드는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: copies(),
        caption:
          "파이프라인이 열 개, 스무 개로 늘면 Gradle 호출, 테스트 리포트 수집, 알림 같은 같은 코드가 복사됩니다.",
      },
      {
        svg: lib(),
        caption:
          "shared library 는 이걸 따로 저장소로 빼는 방법입니다. vars/ 아래 파일 이름이 그대로 전역 step 이 되고, src/ 에는 Groovy 클래스, resources/ 에는 비 Groovy 파일을 둡니다.",
      },
      {
        svg: use(),
        caption:
          "@Library 로 선언하고 버전을 @ 뒤에 붙여 고정합니다. buildAndroid() 같은 step 하나에 Gradle 호출, 테스트 리포트 수집, 알림을 모아 둡니다.",
      },
      {
        svg: scan(),
        caption:
          "Multibranch Pipeline 은 저장소를 스캔해 Jenkinsfile 이 있는 브랜치마다 job 을 자동으로 만들고, 브랜치마다 다른 Jenkinsfile 을 쓸 수도 있습니다.",
      },
      {
        svg: pr(),
        caption:
          "PR 검증에는 GitHub, Bitbucket, GitLab Branch Source 나 Gitea 같은 플러그인이 필요하고 CHANGE_ID 로 PR 번호를 압니다. 브랜치 추가와 삭제 반영은 주기적 스캔을 켜야 합니다.",
      },
    ];
  },
};
