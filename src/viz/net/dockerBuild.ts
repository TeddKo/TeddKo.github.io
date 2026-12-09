import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  tc = "b"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, tc);

export const GOOD = [
  "FROM eclipse-temurin:21-jdk",
  "COPY build.gradle.kts ...",
  "RUN ./gradlew dependencies",
  "COPY src ./src",
  "RUN ./gradlew bootJar",
];
export const BAD = [
  "FROM eclipse-temurin:21-jdk",
  "COPY . .",
  "RUN ./gradlew dependencies",
  "RUN ./gradlew bootJar",
];
/** 단계 changed 가 무효가 되면 그 아래 단계는 전부 다시 실행된다. */
export const rebuilt = (steps: string[], changed: number) =>
  steps.map((_, i) => i >= changed);

function steps(list: string[], changed: number, note: string): string {
  let g = "";
  const re = rebuilt(list, changed);
  list.forEach((s, i) => {
    const y = 36 + i * 44;
    g +=
      rect(20, y, 400, 34, "box", 6) +
      text(34, y + 21, s, "mono sm b", "start");
    g += box(
      436,
      y,
      96,
      34,
      re[i] ? "다시 실행" : "캐시 사용",
      re[i] ? "act" : "off",
      re[i] ? "inv b sm" : "mut sm"
    );
    if (i === changed) g += text(546, y + 21, "← 무효", "b hot", "start");
  });
  return g + text(340, 268, note, "b hot");
}

function ctx(): string {
  const items: [string, boolean][] = [
    ["src/", true],
    ["build.gradle.kts", true],
    [".git", false],
    ["build/", false],
    [".gradle/", false],
    [".idea", false],
  ];
  let g =
    rect(20, 24, 280, 200, "soft", 6) +
    text(34, 44, "빌드 컨텍스트", "h", "start");
  items.forEach(([l, keep], i) => {
    g += box(
      34,
      54 + i * 28,
      252,
      24,
      keep ? l : l + "  (.dockerignore 로 제외)",
      keep ? "box" : "off",
      keep ? "mono sm b" : "mono sm mut"
    );
  });
  g += arrow(304, 124, 400, 124, "wire hot");
  g +=
    rect(404, 70, 256, 110, "cmp", 6) +
    text(532, 108, "docker build", "mono b hot");
  g +=
    text(532, 132, "전송이 빠르고", "sm") +
    text(532, 150, "COPY . . 캐시가 사소한 변경에 안 깨짐", "sm");
  return g + text(340, 262, "문법은 .gitignore 와 같습니다", "b");
}

function mount(): string {
  let g = box(20, 50, 340, 34, "COPY src ./src", "act", "mono sm inv b");
  g += box(
    20,
    100,
    340,
    34,
    "RUN --mount=type=cache ... bootJar",
    "act",
    "mono sm inv b"
  );
  g += text(380, 72, "← 소스가 바뀌어 다시 실행", "sm hot", "start");
  g += arrow(190, 138, 190, 176, "wire hot");
  g += box(
    20,
    180,
    340,
    44,
    "Gradle 홈 (레이어 바깥 빌드 캐시)",
    "cmp",
    "b hot"
  );
  g += text(380, 204, "받은 라이브러리를 재사용", "sm b", "start");
  return (
    g + text(340, 268, "레이어가 무효가 돼도 의존성을 다시 받지 않습니다", "b")
  );
}

function apt(): string {
  let g = text(20, 34, "단독으로 두면", "h", "start");
  g += box(20, 44, 300, 34, "RUN apt-get update", "off", "mono sm mut");
  g += text(336, 66, "캐시된 오래된 패키지 목록을 씀", "sm hot", "start");
  g += box(20, 88, 300, 34, "RUN apt-get install ...", "box", "mono sm b");
  g += text(20, 164, "한 줄에 묶으면", "h", "start");
  g += box(
    20,
    174,
    420,
    34,
    "RUN apt-get update && apt-get install ...",
    "cmp",
    "mono sm b hot"
  );
  return (
    g + text(340, 262, "한 줄에 묶으면 오래된 패키지 목록을 쓰지 않습니다", "b")
  );
}

function multi(): string {
  let g =
    rect(20, 24, 290, 204, "soft", 6) +
    text(34, 44, "빌드 스테이지", "h", "start");
  ["JDK", "Gradle", "소스"].forEach(
    (l, i) => (g += box(34, 56 + i * 38, 120, 30, l, "off", "b mut"))
  );
  g += box(170, 100, 124, 44, "bootJar 결과 jar", "cmp", "mono sm b hot");
  g +=
    rect(370, 24, 290, 204, "soft", 6) +
    text(384, 44, "실행 스테이지", "h", "start");
  g += box(384, 70, 262, 40, "JRE 이미지", "box");
  g += box(384, 122, 262, 40, "app.jar", "cmp", "mono b hot");
  g +=
    arrow(296, 122, 382, 142, "wire hot") +
    text(340, 176, "COPY --from=build", "sm mono hot");
  return (
    g +
    text(
      340,
      262,
      "최종 이미지에는 JDK, Gradle, 소스가 없고 jar 와 JRE 만 남습니다",
      "b"
    )
  );
}

export const viz: NetViz = {
  title: "자주 바뀌는 것을 아래에 두면 레이어 캐시가 살아남는다",
  label:
    "Dockerfile 명령 순서에 따라 레이어 캐시가 무효가 되는 범위, .dockerignore, 빌드 캐시 마운트, 멀티 스테이지 빌드 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      {
        svg: steps(
          BAD,
          1,
          "COPY . . 가 무효가 되면 의존성 다운로드까지 다시 합니다"
        ),
        caption:
          "Docker 는 명령을 위에서 아래로 실행하며 캐시를 확인하고, 한 단계가 무효가 되면 그 아래는 전부 다시 합니다. 소스를 통째로 먼저 복사하면 매번 의존성을 받습니다.",
      },
      {
        svg: steps(GOOD, 3, "의존성 레이어는 캐시에서 끝납니다"),
        caption:
          "의존성 파일을 먼저 복사해 받아 두고 소스를 나중에 복사하면, 소스만 고친 빌드에서 의존성 다운로드가 캐시에서 끝납니다.",
      },
      {
        svg: steps(
          GOOD,
          1,
          "의존성 선언 파일은 가끔 바뀌고, 바뀌면 아래가 전부 다시 실행됩니다"
        ),
        caption:
          "의존성 선언 파일(build.gradle.kts)이 바뀌면 그 아래는 전부 다시 실행됩니다. 가끔 바뀌는 쪽을 위에 둔 이유입니다.",
      },
      {
        svg: ctx(),
        caption:
          ".git, build/, .gradle/, IDE 설정이 컨텍스트에 딸려 가면 전송이 느려지고 COPY . . 의 캐시가 사소한 변경에도 깨집니다.",
      },
      {
        svg: mount(),
        caption:
          "RUN --mount=type=cache 는 Gradle 홈을 레이어 바깥의 빌드 캐시로 둡니다. BuildKit 의 Dockerfile 확장 문법입니다.",
      },
      {
        svg: apt(),
        caption:
          "RUN apt-get update 를 단독으로 두면 캐시된 오래된 패키지 목록을 쓰게 되니 apt-get install 과 한 줄에 묶으라는 경고가 문서에 있습니다.",
      },
      {
        svg: multi(),
        caption:
          "빌드 도구가 있는 스테이지와 실행만 하는 스테이지를 나눕니다. 독립적인 스테이지는 BuildKit 이 병렬로 빌드할 수 있습니다.",
      },
    ];
  },
};
