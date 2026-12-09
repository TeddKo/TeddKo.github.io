import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const DESIRED = 3;
/** 양수면 Pod 를 만들고 음수면 지운다. 조정 루프가 메우는 차이. */
export const diff = (desired: number, observed: number) => desired - observed;

type P = "ok" | "dead" | "new" | "extra";
const CLS: Record<P, string> = {
  ok: "box",
  dead: "off",
  new: "cmp",
  extra: "cmp",
};
const TAG: Record<P, string> = {
  ok: "Running",
  dead: "죽음",
  new: "새로 생성",
  extra: "수동 생성",
};

function draw(pods: P[], observed: number, note: string, arrows = ""): string {
  let g =
    rect(16, 16, 250, 44, "box", 6) +
    text(141, 35, "Deployment: 복제본 " + DESIRED + " (선언)", "b") +
    text(141, 52, "관측한 Pod: " + observed, "sm mut") +
    rect(16, 96, 648, 112, "panel", 8) +
    text(26, 112, "Pod", "h", "start");
  pods.forEach((p, i) => {
    const x = 56 + i * 150;
    g += rect(x, 128, 110, 56, CLS[p], 6);
    g += text(x + 55, 152, "Pod " + (i + 1), "b" + (p === "ok" ? "" : " hot"));
    g += text(x + 55, 172, TAG[p], "sm mut");
  });
  return g + arrows + text(340, 244, note, "b hot");
}

const up = arrow(141, 62, 141, 94, "wire hot");
const same: P[] = ["ok", "ok", "ok"];

export const viz: NetViz = {
  title: "선언한 값이 항상 이기는 조정 루프",
  label:
    "복제본 3개로 선언한 Deployment 에서 Pod 하나가 죽으면 컨트롤러가 하나를 새로 만들고, 수동으로 Pod 를 더 만들면 하나를 지우는 조정 루프",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    return [
      {
        svg: draw(same, 3, "원하는 상태 3 = 관측한 상태 3, 할 일 없음", up),
        caption:
          "'컨테이너를 세 개 띄워라' 가 아니라 '이 앱의 복제본은 세 개여야 한다' 를 선언합니다. 컨트롤러는 현재 상태를 계속 관측합니다.",
      },
      {
        svg: draw(["ok", "dead", "ok"], 2, "관측 2, 원하는 상태 3"),
        caption:
          "Pod 하나가 죽었습니다. 사람이 장애를 알아채고 대응하는 것이 아니라 루프가 먼저 차이를 봅니다.",
      },
      {
        svg: draw(
          ["ok", "dead", "ok"],
          2,
          "차이 " + diff(DESIRED, 2) + ": Pod 를 하나 더 만든다",
          up
        ),
        caption:
          "선언한 3 과 관측한 2 가 다르니 컨트롤러가 차이만큼 Pod 를 만듭니다.",
      },
      {
        svg: draw(["ok", "new", "ok"], 3, "다시 3 = 3"),
        caption:
          "새 Pod 가 떠서 선언과 현실이 다시 맞습니다. 루프는 끊임없이 반복됩니다.",
      },
      {
        svg: draw(
          ["ok", "ok", "ok", "extra"],
          4,
          "수동으로 Pod 를 하나 더 만들면 4"
        ),
        caption:
          "사람이 Pod 를 수동으로 하나 더 만들어도 관측한 상태가 4 가 되어 선언과 달라집니다.",
      },
      {
        svg: draw(
          ["ok", "ok", "ok"],
          3,
          "차이 " +
            diff(DESIRED, 4) +
            ": 하나를 지운다. 선언한 값이 항상 이긴다",
          up
        ),
        caption:
          "4 가 되는 순간 컨트롤러가 하나를 지웁니다. 수동으로 만진 것은 결국 원래대로 돌아갑니다.",
      },
    ];
  },
};
