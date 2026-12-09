import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

/** built-in 노드(controller 안)의 executor 수. 문서는 여기서 빌드를 돌리지 않기를 권한다. */
export const BUILT_IN_EXECUTORS = 0;
export const AGENTS = [
  { name: "agent: Linux", sub: "안드로이드 빌드", executors: 2 },
  { name: "agent: macOS", sub: "iOS 빌드", executors: 1 },
  { name: "agent: Windows", sub: "윈도우 머신", executors: 1 },
] as const;
export const HOME = ["설정", "job 정의", "빌드 기록", "plugins/*.jpi"] as const;

const AX = [40, 250, 460];

type Opts = {
  git?: boolean;
  assign?: boolean;
  slots?: boolean;
  back?: boolean;
  builtIn?: boolean;
  home?: boolean;
};

function draw(o: Opts, note: string, hot = true): string {
  let g = rect(
    200,
    16,
    280,
    o.builtIn ? 136 : 76,
    o.builtIn ? "cmp" : "box",
    6
  );
  g += text(340, 40, "controller", "b");
  g += text(340, 58, "설정 · 인증 · 권한", "sm mut");
  g += text(340, 76, "pipeline · 플러그인 · credentials", "sm mut");
  if (o.git) {
    g += rect(16, 36, 100, 36, "box", 6) + text(66, 59, "Git 저장소", "b");
    g +=
      arrow(116, 54, 198, 54, "wire hot") + text(157, 46, "webhook", "sm hot");
  }
  if (o.back) {
    g +=
      rect(540, 36, 120, 36, "box", 6) +
      text(600, 59, "산출물 보관 · 배포", "sm b");
    g += arrow(482, 54, 538, 54, "wire blue");
  }
  if (o.builtIn) {
    g += rect(220, 100, 240, 40, "box", 6);
    g += text(
      340,
      125,
      "built-in 노드 executor = " + BUILT_IN_EXECUTORS,
      "mono b"
    );
  }
  if (o.home) {
    g += rect(200, 110, 280, 112, "cmp", 6);
    g += text(340, 134, "Jenkins Home 디렉터리", "b hot");
    HOME.forEach((h, i) => {
      g += text(340, 158 + i * 16, h, "mono sm");
    });
  } else if (!o.builtIn) {
    AGENTS.forEach((a, i) => {
      g += rect(AX[i], 150, 180, 76, "box", 6);
      g += text(AX[i] + 90, 172, a.name, "b");
      g += text(AX[i] + 90, 188, a.sub, "sm mut");
      if (o.assign) g += arrow(340, 94, AX[i] + 90, 148, "wire hot");
      if (o.back && i === 0) g += arrow(AX[0] + 90, 148, 300, 94, "wire blue");
      for (let k = 0; k < a.executors; k++) {
        const busy = o.slots && i === 0;
        g += rect(AX[i] + 20 + k * 76, 198, 66, 20, busy ? "cmp" : "off", 4);
        g += text(
          AX[i] + 53 + k * 76,
          212,
          busy ? "빌드 #" + (41 + k) : "executor",
          "sm" + (busy ? " b" : " mut")
        );
      }
    });
  }
  return g + text(340, 252, note, hot ? "b hot" : "b");
}

export const viz: NetViz = {
  title: "controller 는 관리하고 agent 의 executor 가 빌드를 돌린다",
  label:
    "Jenkins controller 가 webhook 을 받아 agent 의 executor 에 빌드를 배정하고, 데이터는 Jenkins Home 에 모이는 구조",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: draw({ git: true }, "webhook 이 controller 를 깨웁니다"),
        caption:
          "Git 저장소의 webhook 이 controller 를 깨웁니다. controller 는 Jenkins 서비스 자체로 설정, 인증, 권한을 맡습니다.",
      },
      {
        svg: draw({ assign: true }, "controller 가 작업을 agent 에 배정합니다"),
        caption:
          "agent 는 170KB 짜리 Java 클라이언트 프로세스로 controller 에 연결해 대신 작업을 실행합니다. Java 가 도는 OS 면 어디든 agent 가 되어 리눅스, 맥, 윈도우를 한 controller 에 붙일 수 있습니다.",
      },
      {
        svg: draw(
          { assign: true, slots: true },
          "executor 2개 = 동시에 빌드 2개"
        ),
        caption:
          "executor 는 작업을 실행하는 슬롯입니다. Gradle 빌드는 메모리를 많이 쓰니 코어 수만큼 executor 를 늘리면 오히려 느려지는 경우가 많습니다.",
      },
      {
        svg: draw({ builtIn: true }, "끄려면 executor 수를 0 으로 둡니다"),
        caption:
          "controller 안의 built-in 노드에서 빌드를 돌리는 것은 보안, 성능, 확장성 때문에 문서가 권하지 않습니다. 처음 설치하면 executor 를 0 으로 두는 일을 제일 먼저 합니다.",
      },
      {
        svg: draw(
          { assign: true, slots: true, back: true },
          "결과와 산출물은 controller 로 돌아와 기록됩니다",
          false
        ),
        caption:
          "controller 는 관리와 기록을 맡고 실제 빌드는 agent 의 executor 에서 돕니다. 결과는 controller 로 돌아와 산출물 보관과 배포로 이어집니다.",
      },
      {
        svg: draw(
          { home: true },
          "이 디렉터리가 날아가면 CI 가 통째로 날아갑니다"
        ),
        caption:
          "데이터는 전부 Jenkins Home 디렉터리에 있습니다. 백업은 이 디렉터리를 어떻게 지키느냐의 문제입니다.",
      },
    ];
  },
};
