import { rect, text, type NetViz, type Scene } from "./svg.ts";

export const PERIOD_S = 5;
export const FAILURE_THRESHOLD = 30;
/** startup 프로브가 기동을 기다려 주는 최대 시간(초). */
export const startupBudget = () => PERIOD_S * FAILURE_THRESHOLD;

type St = "on" | "wait" | "fail";
const CLS: Record<St, string> = { on: "cmp", wait: "off", fail: "box" };

function draw(
  pod: string,
  probes: [St, string][],
  inSvc: boolean,
  note: string
): string {
  const names = ["startup", "liveness", "readiness"];
  let g =
    text(16, 24, "Pod", "h", "start") +
    rect(16, 36, 150, 70, inSvc || pod !== "" ? "box" : "off", 6) +
    text(91, 66, "Spring Boot", "b") +
    text(91, 88, pod, "sm mut");
  probes.forEach(([s, t], i) => {
    const y = 36 + i * 52;
    g += rect(210, y, 270, 42, CLS[s], 6);
    g += text(224, y + 26, names[i], "b" + (s === "on" ? " hot" : ""), "start");
    g += text(466, y + 26, t, "sm mut", "end");
  });
  g += rect(520, 36, 144, 70, inSvc ? "cmp" : "off", 6);
  g += text(592, 66, "Service 대상", "b" + (inSvc ? " hot" : " mut"));
  g += text(592, 88, inSvc ? "트래픽 받음" : "트래픽 없음", "sm mut");
  return g + text(340, 220, note, "b hot");
}

const hold: [St, string] = ["wait", "보류"];

export const viz: NetViz = {
  title: "startup, readiness, liveness 프로브의 역할",
  label:
    "startup 프로브가 기동을 기다리는 동안 liveness 와 readiness 를 미루고, readiness 실패는 Service 대상에서만 빼고 liveness 실패는 컨테이너를 재시작하는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          "기동 중",
          [["on", "성공할 때까지 대기"], hold, hold],
          false,
          "startup: 느리게 뜨는 앱을 기다림"
        ),
        caption:
          "JVM 앱은 기동이 느립니다. startup 프로브가 성공할 때까지 나머지 두 프로브를 미룹니다. 예제 설정은 " +
          PERIOD_S +
          "초 간격 최대 " +
          FAILURE_THRESHOLD +
          "번, 곧 " +
          startupBudget() +
          "초입니다.",
      },
      {
        svg: draw(
          "기동 완료",
          [
            ["fail", "통과"],
            ["on", "시작"],
            ["on", "시작"],
          ],
          false,
          "startup 통과: liveness, readiness 시작"
        ),
        caption:
          "startup 이 성공하면 liveness 와 readiness 가 일을 시작합니다. 이게 없으면 부팅 중인 앱을 liveness 가 죽였다 살리기를 반복합니다.",
      },
      {
        svg: draw(
          "Running",
          [
            ["fail", "통과"],
            ["fail", "정상"],
            ["on", "성공"],
          ],
          true,
          "readiness 성공: 트래픽을 받아도 되는 상태"
        ),
        caption:
          "readiness 는 트래픽을 받아도 되는지를 봅니다. 성공하면 Service 의 대상에 들어갑니다.",
      },
      {
        svg: draw(
          "Running (재시작 없음)",
          [
            ["fail", "통과"],
            ["fail", "정상"],
            ["on", "실패"],
          ],
          false,
          "readiness 실패: Service 대상에서만 빠짐"
        ),
        caption:
          "readiness 가 실패하면 Service 의 대상에서 빠지고, 컨테이너는 재시작되지 않습니다. DB 같은 외부 의존성 확인은 여기에 둡니다.",
      },
      {
        svg: draw(
          "kubelet 이 재시작",
          [
            ["fail", "통과"],
            ["on", "실패"],
            ["wait", "재시작 후 다시"],
          ],
          false,
          "liveness 실패: 컨테이너를 죽이고 다시 띄움"
        ),
        caption:
          "liveness 는 컨테이너가 망가져 재시작이 필요한 상태인지를 봅니다. 실패하면 kubelet 이 컨테이너를 죽이고 다시 띄웁니다.",
      },
      {
        svg:
          text(16, 24, "liveness 에 DB 확인을 넣으면", "h", "start") +
          [0, 1, 2]
            .map(
              i =>
                rect(16 + i * 150, 40, 130, 50, "off", 6) +
                text(81 + i * 150, 70, "Pod " + (i + 1) + " 재시작", "b")
            )
            .join("") +
          text(16, 124, "readiness 에 두면", "h", "start") +
          [0, 1, 2]
            .map(
              i =>
                rect(16 + i * 150, 140, 130, 50, "box", 6) +
                text(81 + i * 150, 164, "Pod " + (i + 1), "b") +
                text(81 + i * 150, 182, "대상에서만 빠짐", "sm mut")
            )
            .join("") +
          text(
            340,
            224,
            "DB 장애 때 모든 Pod 가 한꺼번에 재시작되는 연쇄를 피한다",
            "b hot"
          ),
        caption:
          "liveness 에 외부 의존성 확인을 넣으면 DB 장애 때 모든 Pod 가 한꺼번에 재시작됩니다. 외부 상태 확인은 readiness 쪽에 둡니다.",
      },
    ];
  },
};
