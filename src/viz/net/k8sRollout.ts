import { rect, text, type NetViz, type Scene } from "./svg.ts";

export const REPLICAS = 2;
export const MAX_SURGE = 1;
export const MAX_UNAVAILABLE = 0;

/** v1 과 v2 ReplicaSet 의 ready 와 not-ready Pod 수. */
export type Step = { v1: number; v2: number; v2n: number };
export const STEPS: Step[] = [
  { v1: 2, v2: 0, v2n: 0 },
  { v1: 2, v2: 0, v2n: 1 },
  { v1: 1, v2: 1, v2n: 0 },
  { v1: 1, v2: 1, v2n: 1 },
  { v1: 0, v2: 2, v2n: 0 },
];
/** 롤링 업데이트 한도 안인지: 가용 Pod 는 복제본 - maxUnavailable 이상, 전체는 복제본 + maxSurge 이하. */
export const withinLimits = (s: Step) =>
  s.v1 + s.v2 >= REPLICAS - MAX_UNAVAILABLE &&
  s.v1 + s.v2 + s.v2n <= REPLICAS + MAX_SURGE;

function row(
  y: number,
  name: string,
  ready: number,
  notReady: number,
  cls: string,
  hot: boolean
) {
  let g = text(16, y + 28, name, "b" + (hot ? " hot" : ""), "start");
  for (let i = 0; i < ready; i++)
    g +=
      rect(190 + i * 110, y, 96, 44, cls, 6) +
      text(238 + i * 110, y + 27, "ready", "sm");
  for (let i = 0; i < notReady; i++) {
    const x = 190 + (ready + i) * 110;
    g +=
      rect(x, y, 96, 44, "off", 6) + text(x + 48, y + 27, "기동 중", "sm mut");
  }
  return g;
}

function draw(
  s: Step,
  note: string,
  rs2 = true,
  tpl = "Pod 템플릿 v1"
): string {
  return (
    text(
      16,
      22,
      "Deployment: 복제본 " +
        REPLICAS +
        ", maxSurge " +
        MAX_SURGE +
        ", maxUnavailable " +
        MAX_UNAVAILABLE,
      "h",
      "start"
    ) +
    text(664, 22, tpl, "b hot", "end") +
    row(48, "ReplicaSet v1", s.v1, 0, "box", false) +
    (rs2
      ? row(116, "ReplicaSet v2", s.v2, s.v2n, "cmp", true)
      : text(16, 144, "ReplicaSet v2 (없음)", "sm mut", "start")) +
    text(340, 214, note, "b hot")
  );
}

export const viz: NetViz = {
  title: "Deployment 롤링 업데이트와 롤백",
  label:
    "Deployment 의 Pod 템플릿을 바꾸면 새 ReplicaSet 이 만들어지고 maxSurge 1, maxUnavailable 0 으로 Pod 가 하나씩 교체되며, rollout undo 로 이전 ReplicaSet 으로 되돌리는 과정",
  W: 680,
  H: 234,
  scenes(): Scene[] {
    const [a, b, c, d, e] = STEPS;
    return [
      {
        svg: draw(a, "v1 Pod 2개가 서비스 중", false),
        caption:
          "아래 예제 설정 기준으로, 복제본 2개를 v1 ReplicaSet 이 관리하고 있습니다. Pod 를 직접 만들지 않고 Deployment 로 만듭니다.",
      },
      {
        svg: draw(
          b,
          "새 ReplicaSet v2 생성, Pod 1개 추가 (maxSurge 1)",
          true,
          "Pod 템플릿 v2"
        ),
        caption:
          "Deployment 의 Pod 템플릿을 바꾸면 새 ReplicaSet 이 만들어집니다. 새 Pod 는 ready 가 되기 전이라 v1 은 그대로 둡니다.",
      },
      {
        svg: draw(c, "v2 ready 가 된 뒤 v1 하나를 내림", true, "Pod 템플릿 v2"),
        caption:
          "maxUnavailable 0 이라 새 Pod 가 ready 가 된 뒤에야 이전 Pod 를 내립니다. 가용 Pod 는 항상 2개 이상입니다.",
      },
      {
        svg: draw(
          d,
          "다시 v2 하나 추가, 전체는 복제본+1 이하",
          true,
          "Pod 템플릿 v2"
        ),
        caption:
          "새것은 점점 늘리고 이전 것은 점점 줄여 갑니다. 한 대씩 안전하게 교체되는 대신 배포가 조금 느려집니다.",
      },
      {
        svg: draw(e, "v2 Pod 2개로 교체 완료", true, "Pod 템플릿 v2"),
        caption: "Deployment 가 소유한 ReplicaSet 은 직접 건드리지 않습니다.",
      },
      {
        svg: draw(
          a,
          "kubectl rollout undo: 이전 ReplicaSet 으로",
          true,
          "Pod 템플릿 v1"
        ),
        caption:
          "롤백은 이전 ReplicaSet 으로 되돌리는 동작이라서 kubectl rollout undo 한 줄이면 됩니다. 되돌릴 때도 같은 롤링 방식으로 교체합니다.",
      },
    ];
  },
};
