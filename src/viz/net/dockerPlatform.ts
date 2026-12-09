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

const CX = [20, 245, 470];
const CARDS = [
  {
    t: "QEMU 에뮬레이션",
    l: [
      "Dockerfile 수정 불필요",
      "가장 쉬움",
      "네이티브 빌드보다 훨씬 느릴 수 있음",
    ],
  },
  {
    t: "네이티브 노드",
    l: [
      "노드 여러 개를 한 빌더에 묶음",
      "더 빠름",
      "에뮬레이션 안 되는 경우도 해결",
    ],
  },
  {
    t: "크로스 컴파일",
    l: [
      "빌드 스테이지를",
      "--platform=$BUILDPLATFORM 로 고정",
      "TARGETOS, TARGETARCH 를 컴파일러에",
    ],
  },
];

function strategy(active: number): string {
  let g = "";
  CARDS.forEach((c, i) => {
    const on = i === active;
    g +=
      rect(CX[i], 30, 200, 170, on ? "cmp" : "soft", 6) +
      text(CX[i] + 100, 56, c.t, on ? "b hot" : "b mut");
    if (on)
      c.l.forEach((l, j) => (g += text(CX[i] + 100, 92 + j * 32, l, "sm")));
  });
  return g + text(340, 236, "멀티 플랫폼 빌드 전략 세 가지", "b");
}

function mismatch(): string {
  let g = box(20, 50, 150, 56, "M 시리즈 Mac", "box");
  g +=
    arrow(172, 78, 248, 78, "wire") + text(210, 66, "docker build", "sm mono");
  g += box(250, 50, 150, 56, "arm64 이미지", "cmp", "b hot");
  g +=
    arrow(402, 78, 478, 78, "wire") + text(440, 66, "push / pull", "sm mono");
  g += box(480, 50, 180, 56, "amd64 서버", "box");
  g += box(480, 136, 180, 40, "exec format error", "act", "inv b mono");
  g += arrow(570, 110, 570, 134, "wire hot");
  return (
    g +
    text(
      340,
      236,
      "옵션 없이 빌드하면 빌드한 머신의 아키텍처 이미지가 나옵니다",
      "b"
    )
  );
}

function buildx(): string {
  let g = box(20, 40, 170, 56, "M 시리즈 Mac", "box");
  g += arrow(192, 68, 238, 68, "wire hot");
  g +=
    rect(240, 24, 200, 88, "cmp", 6) + text(340, 44, "manifest list", "b hot");
  g +=
    box(252, 56, 84, 44, "amd64", "box", "mono b") +
    box(344, 56, 84, 44, "arm64", "box", "mono b");
  g +=
    arrow(442, 52, 518, 52, "wire blue") +
    arrow(442, 84, 518, 124, "wire blue");
  g +=
    box(520, 30, 140, 44, "amd64 서버", "box") +
    box(520, 104, 140, 44, "arm64 서버", "box");
  g += text(
    340,
    160,
    "docker buildx build --platform linux/amd64,linux/arm64 --push",
    "mono sm b"
  );
  return (
    g +
    text(
      340,
      236,
      "서버는 manifest list 에서 자기 아키텍처 이미지를 받습니다",
      "b hot"
    )
  );
}

function jvm(): string {
  let g = box(20, 80, 190, 56, "app.jar (아키텍처 무관)", "cmp", "b hot");
  g +=
    arrow(212, 100, 288, 66, "wire hot") +
    arrow(212, 116, 288, 150, "wire hot");
  g +=
    box(290, 40, 370, 52, "JRE (amd64) + app.jar", "box", "mono b") +
    box(290, 124, 370, 52, "JRE (arm64) + app.jar", "box", "mono b");
  return (
    g +
    text(
      340,
      236,
      "달라지는 것은 베이스 이미지(JRE)뿐이라 에뮬레이션 부담이 작습니다",
      "b"
    )
  );
}

function store(): string {
  let g =
    rect(20, 30, 300, 150, "cmp", 6) +
    text(170, 56, "Docker Desktop · Engine 29.0 이상", "b hot");
  g +=
    text(170, 80, "(29.0: 2025년 11월 10일)", "sm mut") +
    text(170, 120, "containerd 이미지 저장소가 기본", "sm b") +
    text(170, 144, "manifest list 지원", "sm b");
  g +=
    rect(360, 30, 300, 150, "soft", 6) +
    text(510, 56, "그보다 오래된 환경", "b");
  g +=
    text(510, 104, "docker-container 드라이버 빌더 생성", "sm b") +
    text(510, 128, "--push 로 레지스트리에 바로 올림", "sm b");
  return (
    g +
    text(
      340,
      236,
      "멀티 플랫폼 결과물은 manifest list 를 지원하는 저장소가 필요합니다",
      "b"
    )
  );
}

export const viz: NetViz = {
  title: "Apple silicon 에서 빌드하면 arm64 이미지가 나온다",
  label:
    "M 시리즈 Mac 에서 만든 arm64 이미지가 amd64 서버에서 exec format error 가 나는 이유와 buildx 멀티 플랫폼 빌드 전략",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    return [
      {
        svg: mismatch(),
        caption:
          "M 시리즈 Mac 에서 아무 옵션 없이 이미지를 빌드하면 arm64 이미지가 나옵니다. amd64 서버에 올리면 exec format error 로 컨테이너가 뜨지 않습니다.",
      },
      {
        svg: buildx(),
        caption:
          "buildx 로 대상 플랫폼을 지정하면 아키텍처마다 이미지를 만들어 하나의 manifest list 로 묶습니다.",
      },
      {
        svg: strategy(0),
        caption:
          "QEMU 에뮬레이션은 Dockerfile 을 고칠 필요가 없어 가장 쉽지만 네이티브 빌드보다 훨씬 느릴 수 있습니다.",
      },
      {
        svg: strategy(1),
        caption:
          "여러 네이티브 노드를 하나의 빌더에 묶으면 더 빠르고 에뮬레이션이 안 되는 경우도 풀립니다.",
      },
      {
        svg: strategy(2),
        caption:
          "크로스 컴파일은 빌드 스테이지를 --platform=$BUILDPLATFORM 으로 빌더의 네이티브 아키텍처에 고정하고 TARGETOS, TARGETARCH 를 컴파일러에 넘깁니다.",
      },
      {
        svg: jvm(),
        caption:
          "JVM 앱은 바이트코드가 아키텍처와 무관해서 jar 빌드는 어디서 하든 같고, 달라지는 것은 베이스 이미지(JRE)뿐입니다.",
      },
      {
        svg: store(),
        caption:
          "Docker Desktop 과 Docker Engine 29.0 이상은 containerd 이미지 저장소가 기본입니다. 그보다 오래된 환경이면 docker-container 드라이버 빌더를 만들고 --push 로 올립니다.",
      },
    ];
  },
};
