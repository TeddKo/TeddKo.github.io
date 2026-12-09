import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

/** 빌드 한 번이 만드는 pod 안의 컨테이너. jnlp 는 Jenkins agent 가 도는 기본 컨테이너 이름이다. */
export const POD = ["jnlp", "builder"] as const;
export const FIXED_AGENTS = 3;

const frame = (t: string) =>
  rect(16, 12, 648, 216, "panel", 8) + text(32, 32, t, "h", "start");

function pod(x: number, y: number, cls: string, label = ""): string {
  let g = rect(x, y, 150, 86, cls, 8);
  g += text(x + 75, y + 18, label || "pod", "sm b");
  POD.forEach((c, i) => {
    g +=
      rect(x + 10 + i * 68, y + 30, 62, 46, cls === "off" ? "off" : "box", 4) +
      text(x + 41 + i * 68, y + 58, c, "mono sm");
  });
  return g;
}

function fixed(): string {
  let g = frame("고정 agent");
  for (let i = 0; i < FIXED_AGENTS; i++) {
    g +=
      rect(60 + i * 200, 56, 160, 76, "off", 6) +
      text(140 + i * 200, 90, "agent " + (i + 1), "b") +
      text(140 + i * 200, 112, "빌드 없음", "sm mut");
  }
  return g + text(340, 180, "쉬는 시간에도 자원을 차지합니다", "b hot");
}

function create(): string {
  let g = frame("빌드 시작");
  g += rect(36, 70, 140, 56, "box", 6) + text(106, 103, "controller", "b");
  g +=
    arrow(178, 98, 258, 98, "wire hot") + text(218, 88, "pod 생성", "sm hot");
  g += pod(262, 56, "cmp", "pod");
  g +=
    text(520, 82, "jnlp: Jenkins agent 가", "sm", "start") +
    text(520, 100, "도는 컨테이너(기본 이름)", "sm", "start");
  g += text(520, 124, "builder: 빌드 도구 컨테이너", "sm", "start");
  return g;
}

function steps(): string {
  let g = frame("container step 으로 나눠 실행");
  g += pod(262, 50, "cmp", "pod");
  g +=
    rect(470, 60, 160, 38, "box", 6) +
    text(550, 84, "container('builder')", "mono sm");
  g += arrow(468, 80, 404, 96, "wire hot");
  g +=
    rect(36, 60, 160, 38, "box", 6) +
    text(116, 84, "defaultContainer", "mono sm");
  g += arrow(198, 80, 270, 96, "wire blue");
  return (
    g + text(340, 206, "다른 컨테이너를 같이 띄워 명령을 나눠 실행합니다", "b")
  );
}

function scale(): string {
  let g = frame("pod 는 빌드가 끝나면 지워집니다");
  g += text(180, 56, "빌드가 몰리는 시간", "b sm");
  [0, 1, 2].forEach(i => {
    g +=
      rect(40 + i * 120, 76, 104, 60, "cmp", 8) +
      text(92 + i * 120, 98, "pod " + (i + 1), "sm b") +
      text(92 + i * 120, 122, "jnlp", "mono sm");
  });
  g += text(500, 56, "한가한 시간", "b sm");
  g += rect(420, 80, 200, 56, "soft", 6) + text(520, 113, "pod 없음", "sm mut");
  return (
    g +
    text(340, 206, "몰리면 늘고 한가하면 사라지니 비용에 유리합니다", "b hot")
  );
}

function pitfall(): string {
  let g = frame("안드로이드에서 걸리는 두 가지");
  g +=
    rect(36, 56, 292, 90, "off", 6) +
    text(182, 90, "SDK 이미지가 큼", "b") +
    text(182, 112, "pull 시간이 늘어납니다", "sm");
  g +=
    rect(352, 56, 292, 90, "off", 6) +
    text(498, 90, "빌드마다 Gradle 캐시 소실", "b") +
    text(498, 112, "pod 와 함께 캐시도 사라집니다", "sm");
  return g + text(340, 190, "고정 agent 와 달리 캐시가 남지 않습니다", "b hot");
}

function fix(): string {
  let g = frame("캐시를 풀어 주는 방법");
  g +=
    rect(36, 56, 292, 84, "cmp", 6) +
    text(182, 90, "캐시 볼륨을 pod 에 붙입니다", "b") +
    text(182, 112, "빌드 사이에 Gradle 캐시 유지", "sm mut");
  g +=
    rect(352, 56, 292, 84, "cmp", 6) +
    text(498, 90, "Gradle 원격 캐시를 씁니다", "b") +
    text(498, 112, "pod 밖에 캐시를 둠", "sm mut");
  return (
    g + text(340, 190, "클러스터 자체는 Kubernetes 글을 참고하세요", "sm mut")
  );
}

export const viz: NetViz = {
  title: "Kubernetes 위에서 빌드마다 pod 를 만드는 agent",
  label:
    "Jenkins Kubernetes 플러그인이 빌드마다 jnlp 컨테이너가 있는 pod 를 만들고 끝나면 지우며, 안드로이드의 이미지 크기와 Gradle 캐시 소실 문제",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: fixed(),
        caption: "고정 agent 를 여러 대 두면 쉬는 시간에도 자원을 차지합니다.",
      },
      {
        svg: create(),
        caption:
          "Kubernetes 플러그인은 빌드가 시작되면 pod 를 하나 만듭니다. pod 안에는 Jenkins agent 가 도는 컨테이너(기본 이름 jnlp)가 있습니다.",
      },
      {
        svg: steps(),
        caption:
          "다른 컨테이너를 같이 띄워서 container step 으로 명령을 나눠 실행할 수 있습니다.",
      },
      {
        svg: scale(),
        caption:
          "빌드가 끝나면 pod 를 지웁니다. 빌드가 몰리는 시간대에는 pod 가 늘고 한가하면 사라지니 비용에 유리합니다.",
      },
      {
        svg: pitfall(),
        caption:
          "안드로이드는 SDK 가 들어 있는 이미지가 커서 pull 시간이 늘고, 빌드마다 Gradle 캐시가 사라진다는 점이 걸립니다.",
      },
      {
        svg: fix(),
        caption:
          "캐시 볼륨을 pod 에 붙이거나 Gradle 원격 캐시를 쓰는 식으로 풉니다.",
      },
    ];
  },
};
