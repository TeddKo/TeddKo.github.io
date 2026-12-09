import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

/** post 블록의 조건. cleanup 은 다른 조건이 모두 평가된 뒤 마지막에 실행된다. */
export const POST = [
  "always",
  "failure",
  "success",
  "unstable",
  "fixed",
  "cleanup",
] as const;
export const STAGES = ["Unit test", "Assemble"] as const;

const frame = (title: string) =>
  rect(16, 12, 648, 206, "panel", 8) + text(32, 32, title, "h mono", "start");

function stages(active: number): string {
  let g = frame("pipeline { ... }") + text(48, 54, "stages", "sm mut", "start");
  STAGES.forEach((s, i) => {
    const x = 48 + i * 200;
    const on = i === active;
    g += rect(x, 62, 180, 100, on ? "cmp" : "box", 6);
    g += text(x + 90, 84, "stage: " + s, "b" + (on ? " hot" : ""));
    g += text(x + 90, 106, "steps", "sm mut");
    g += rect(x + 16, 114, 148, 32, on ? "act" : "off", 4);
    g += text(
      x + 90,
      134,
      i === 0 ? "sh ./gradlew test…" : "sh ./gradlew assemble…",
      "mono sm" + (on ? " inv" : " mut")
    );
  });
  g += arrow(228, 112, 246, 112, "wire hot");
  g +=
    rect(448, 62, 196, 100, "soft", 6) +
    text(546, 84, "post { ... }", "b mono") +
    text(546, 110, "stages 가 끝난 뒤", "sm mut");
  g += text(546, 128, "결과 조건에 따라 실행", "sm mut");
  return g;
}

function post(): string {
  let g = frame("post { ... }");
  POST.forEach((p, i) => {
    const x = 36 + (i % 3) * 208;
    const y = 52 + Math.floor(i / 3) * 76;
    const last = p === "cleanup";
    g += rect(x, y, 188, 56, last ? "cmp" : "box", 6);
    g += text(x + 94, y + 34, p, "mono b" + (last ? " hot" : ""));
  });
  return g;
}

function agent(): string {
  let g = frame("agent { ... }");
  g += rect(36, 46, 292, 100, "box", 6) + text(182, 70, "docker", "b mono");
  g += text(182, 92, "이미지를 적으면 새 컨테이너에서 실행", "sm");
  g += text(182, 110, "args 로 docker run 옵션 전달", "sm mut");
  g +=
    rect(352, 46, 292, 100, "box", 6) + text(498, 70, "kubernetes", "b mono");
  g += text(498, 92, "pod 안에서 실행, pod 정의는 YAML", "sm");
  g += text(498, 110, "Jenkinsfile 이 Multibranch/SCM 에서 와야 함", "sm hot");
  g +=
    rect(36, 158, 608, 44, "cmp", 6) +
    text(
      340,
      185,
      "두 방식 공통: 빌드마다 깨끗한 환경(장점), Gradle 캐시도 같이 사라짐(단점)",
      "b sm"
    );
  return g;
}

function cred(): string {
  let g = frame("environment { X = credentials('id') }");
  const rows: [string, string][] = [
    ["secret text", "값 자체"],
    ["username / password", "user:pass + 변수명_USR, 변수명_PSW"],
    ["SSH 키", "임시 파일 경로"],
    ["지원하지 않는 타입", "파이프라인 실패"],
  ];
  rows.forEach(([a, b], i) => {
    const y = 46 + i * 42;
    const bad = i === 3;
    g +=
      rect(36, y, 200, 32, bad ? "off" : "box", 6) +
      text(136, y + 21, a, "b sm");
    g += arrow(238, y + 16, 280, y + 16, bad ? "wire" : "wire hot");
    g +=
      rect(282, y, 362, 32, bad ? "off" : "cmp", 6) +
      text(463, y + 21, b, "sm" + (bad ? " b" : " mono"));
  });
  return g;
}

function quote(): string {
  let g = frame("secret 은 Groovy 문자열에 보간하지 않습니다");
  g +=
    rect(36, 52, 608, 56, "off", 6) +
    text(52, 76, 'sh "... ${STORE_PASS}"', "mono", "start");
  g += text(
    52,
    96,
    "Groovy 가 값을 문자열에 넣음: 로그 유출 위험",
    "sm mut",
    "start"
  );
  g +=
    rect(36, 128, 608, 56, "cmp", 6) +
    text(52, 152, "sh '... $STORE_PASS'", "mono hot", "start");
  g += text(
    52,
    172,
    "작은따옴표: 쉘 변수로 읽음, 로그 유출 면에서 안전",
    "sm",
    "start"
  );
  return g;
}

export const viz: NetViz = {
  title: "Jenkinsfile 의 stages 와 post, agent, credentials",
  label:
    "Declarative 와 Scripted, stages 와 steps 와 post 의 cleanup 순서, docker 와 kubernetes agent, credentials 바인딩과 secret 보간 주의",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const decl =
      frame("문법 두 가지") +
      rect(36, 46, 292, 100, "cmp", 6) +
      text(182, 72, "Declarative", "b hot") +
      text(182, 94, "pipeline { ... }", "mono") +
      text(182, 116, "구조가 정해져 있어 읽기 쉬움", "sm") +
      rect(352, 46, 292, 100, "box", 6) +
      text(498, 72, "Scripted", "b") +
      text(498, 94, "node { ... }", "mono") +
      text(498, 116, "Groovy 를 거의 그대로 씀", "sm") +
      rect(36, 158, 292, 44, "box", 6) +
      text(182, 185, "막히는 부분만 script { } 로", "sm mono") +
      arrow(182, 148, 182, 156, "wire hot");
    return [
      {
        svg: decl,
        caption:
          "예전의 freestyle job 대신 저장소의 Jenkinsfile 이 표준입니다. 특별한 이유가 없으면 Declarative 로 시작하고, 정말 막히는 부분만 script { } 블록으로 풉니다.",
      },
      {
        svg: stages(0),
        caption: "stages 아래에 stage 가 있고, 각 stage 는 steps 를 가집니다.",
      },
      {
        svg: post(),
        caption:
          "post 블록에는 always, failure, success, unstable, fixed, cleanup 조건이 있습니다. cleanup 은 다른 조건이 다 평가된 뒤 마지막에 실행되어 워크스페이스 정리나 알림을 둡니다.",
      },
      {
        svg: agent(),
        caption:
          "agent 지시어로 stage 가 어디서 돌지 정합니다. docker 는 새 컨테이너, kubernetes 는 pod 안에서 실행하며 깨끗한 환경이 장점이지만 Gradle 캐시도 사라집니다.",
      },
      {
        svg: cred(),
        caption:
          "서명 키와 API 토큰은 Jenkinsfile 에 쓰지 않고 credentials 저장소에 넣어 ID 로 불러 씁니다. 타입에 따라 바인딩되는 값이 다릅니다.",
      },
      {
        svg: quote(),
        caption:
          "Groovy 문자열 안에 secret 을 보간하지 않고 작은따옴표로 쉘 변수를 씁니다.",
      },
    ];
  },
};
