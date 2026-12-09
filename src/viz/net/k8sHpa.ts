import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const TARGET = 70;
export const MIN = 2;
export const MAX = 6;
/** desiredReplicas = ceil[currentReplicas × (현재 지표값 / 목표 지표값)], 정수 연산으로 부동소수 오차를 피한다. */
export const desired = (replicas: number, current: number, target = TARGET) =>
  Math.min(MAX, Math.max(MIN, Math.ceil((replicas * current) / target)));

function pods(n: number, cls = "box") {
  let g = "";
  for (let i = 0; i < n; i++)
    g +=
      rect(330 + i * 55, 150, 46, 40, cls, 6) +
      text(353 + i * 55, 175, "Pod", "sm");
  return g;
}

function chain(hot: boolean, ok = true) {
  return (
    rect(16, 56, 130, 40, ok ? "box" : "off", 6) +
    text(81, 81, "Metrics Server", "b") +
    arrow(148, 76, 188, 76, hot ? "wire hot" : "wire") +
    rect(190, 56, 90, 40, hot ? "cmp" : "box", 6) +
    text(235, 81, "HPA", "b" + (hot ? " hot" : "")) +
    arrow(282, 76, 322, 76, hot ? "wire hot" : "wire") +
    rect(324, 56, 130, 40, "box", 6) +
    text(389, 81, "Deployment", "b")
  );
}

export const viz: NetViz = {
  title: "HPA 가 복제본 수를 계산하는 방식",
  label:
    "HPA 가 Metrics Server 의 CPU 지표를 15초 간격으로 보고 desiredReplicas 공식으로 복제본을 늘리고 줄이는 과정, requests 가 없으면 동작하지 않는 경우",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    return [
      {
        svg:
          text(
            16,
            24,
            "CPU 사용률 목표 " +
              TARGET +
              "% (최소 " +
              MIN +
              ", 최대 " +
              MAX +
              ")",
            "h",
            "start"
          ) +
          chain(true) +
          pods(2) +
          text(
            340,
            224,
            "지표는 Metrics Server, 사용률은 requests 대비 퍼센트",
            "b hot"
          ),
        caption:
          "CPU 사용률을 목표로 쓰려면 지표를 제공하는 Metrics Server 가 별도로 설치되어 있어야 하고, 컨테이너에 CPU requests 가 있어야 합니다. 컨트롤러는 기본적으로 15초 간격으로 지표를 확인합니다.",
      },
      {
        svg:
          text(16, 24, "현재 복제본 2, 평균 사용률 105%", "h", "start") +
          chain(true) +
          pods(2, "cmp") +
          text(340, 224, "ceil(2 × 105/70) = " + desired(2, 105), "b hot"),
        caption:
          "목표 70% 보다 높으면 ceil[현재 복제본 × (현재 지표값 / 목표 지표값)] 로 필요한 수를 구합니다. 2 × 1.5 = 3 입니다. 105% 와 35% 는 예시 값입니다.",
      },
      {
        svg:
          text(
            16,
            24,
            "복제본 " + desired(2, 105) + ", 사용률이 목표 부근",
            "h",
            "start"
          ) +
          chain(false) +
          pods(desired(2, 105), "cmp") +
          text(340, 224, "ceil(3 × 70/70) = " + desired(3, 70), "b hot"),
        caption:
          "복제본이 3개가 되어 평균 사용률이 목표인 70% 에 가까워지면 더 바꾸지 않습니다.",
      },
      {
        svg:
          text(
            16,
            24,
            "부하가 줄어 사용률 35%, 복제본 3에서 2로",
            "h",
            "start"
          ) +
          chain(true) +
          pods(desired(3, 35), "cmp") +
          text(
            340,
            224,
            "ceil(3 × 35/70) = " +
              desired(3, 35) +
              ", 최소 " +
              MIN +
              " 아래로는 안 줄임",
            "b hot"
          ),
        caption:
          "부하가 줄면 같은 식으로 복제본이 줄어듭니다. 예제 HPA 의 minReplicas 는 2, maxReplicas 는 6 입니다.",
      },
      {
        svg:
          text(16, 24, "requests 없는 컨테이너가 있으면", "h", "start") +
          chain(false) +
          pods(2, "off") +
          text(
            340,
            224,
            "그 지표에 대해 HPA 는 아무 동작도 하지 않음",
            "b hot"
          ),
        caption:
          "사용률은 requests 대비 퍼센트로 계산하므로, 요청값이 없는 컨테이너가 있으면 HPA 는 그 지표에 대해 아무 동작도 하지 않습니다.",
      },
    ];
  },
};
