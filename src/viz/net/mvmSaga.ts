import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, dot, node, sc, seg } from "./mvmKit.ts";

const NAMES = ["주문", "결제", "재고"];
const X = [40, 265, 490];
const TX = [30, 250, 470];
const STEP = ["T1 결제", "T2 재고 확보", "T3 주문 확정"];
const DB = ["결제 DB", "재고 DB", "주문 DB"];

function steps(cls: string[], db: string[]): string {
  let g = "";
  TX.forEach((x, i) => {
    g += node(x, 40, 170, 50, STEP[i], cls[i]);
    g += arrow(x + 85, 92, x + 85, 138, "wire faint");
    g += node(x + 30, 140, 110, 34, DB[i], db[i]);
  });
  return g;
}

/** 큰 트랜잭션 하나가 갈라져 로컬 트랜잭션 셋이 되고, 이벤트 점이 단계를 잇는다. */
function chain(t: number): string {
  const split = seg(t, 0.15, 0.3);
  const run = seg(t, 0.35, 0.95);
  const done = (i: number) => (t >= 0.35 && run >= i / 2 ? "cmp" : "soft");
  let g = steps(["box", "box", "box"], [0, 1, 2].map(done));
  if (split === 0)
    g +=
      rect(20, 128, 640, 58, "cmp", 8) +
      text(340, 202, "분산 트랜잭션", "sm hot");
  if (split > 0 && split < 1)
    g += text(340, 202, "분산 트랜잭션 어려움", "sm hot b");
  if (split === 1) {
    TX.forEach(x => (g += rect(x + 22, 132, 126, 50, "panel", 8)));
    g += text(340, 202, "로컬 트랜잭션 ×3", "sm hot b");
  }
  if (t >= 0.35)
    g += dot(
      along(
        [
          [115, 112],
          [335, 112],
          [555, 112],
        ],
        run
      ),
      "act",
      6
    );
  return g;
}

/** T2 가 실패하면 점이 되돌아가 T1 을 환불로 되돌리고 주문이 취소로 끝난다. */
function compensate(t: number): string {
  const fail = t >= 0.3;
  let g = steps(
    ["box", fail ? "off" : "cmp", "box"],
    [t >= 0.75 ? "off" : "cmp", "soft", "soft"]
  );
  if (fail) g += text(335, 102, "✕", "b hot");
  if (t < 0.3)
    g += dot(
      along(
        [
          [115, 112],
          [335, 112],
        ],
        seg(t, 0, 0.3)
      ),
      "act",
      6
    );
  else if (t < 0.6)
    g += dot(
      along(
        [
          [335, 112],
          [115, 112],
        ],
        seg(t, 0.3, 0.6)
      ),
      "act",
      6
    );
  if (t >= 0.6) {
    g += rect(30, 200, 170, 40, "act", 6) + text(115, 225, "C1 환불", "b inv");
    g += arrow(115, 176, 115, 198, "wire hot");
  }
  if (t >= 0.8) {
    g +=
      arrow(202, 220, 468, 220, "wire hot") + text(222, 212, "보상", "sm hot");
    g +=
      rect(470, 200, 170, 40, "act", 6) + text(555, 225, "주문 취소", "b inv");
  }
  return g;
}

/** 이벤트 점이 서비스 사이를 돌고, 실패 이벤트는 거꾸로 가서 결제 보상을 촉발한다. */
function choreo(t: number): string {
  let g = "";
  if (t < 0.5)
    g += dot(
      along(
        [
          [115, 82],
          [340, 82],
          [565, 82],
        ],
        seg(t, 0, 0.5)
      ),
      "act",
      6
    );
  if (t >= 0.5 && t < 0.8)
    g += dot(
      along(
        [
          [565, 108],
          [345, 150],
        ],
        seg(t, 0.5, 0.8)
      ),
      "bluebox",
      6
    );
  X.forEach((x, i) => (g += node(x, 60, 150, 44, NAMES[i] + " 서비스")));
  g += arrow(192, 82, 263, 82, "wire") + arrow(417, 82, 488, 82, "wire");
  g += text(228, 72, "이벤트", "sm hot") + text(452, 72, "이벤트", "sm hot");
  g += arrow(500, 108, 355, 150, "wire faint");
  g +=
    t >= 0.8
      ? rect(265, 150, 150, 44, "act", 6) + text(340, 177, "결제 보상", "b inv")
      : node(265, 150, 150, 44, "결제 보상", "off");
  if (t >= 0.5) g += text(440, 146, "실패 이벤트", "sm blue");
  return g;
}

/** 오케스트레이터가 명령을 하나씩 보내고 응답을 받으며, 실패 응답 뒤에 환불 명령을 보낸다. */
function orch(t: number): string {
  const sv = [1, 2, 0];
  const cmd = (i: number, u: number) =>
    dot(
      along(
        [
          [340, 66],
          [X[i] + 55, 148],
        ],
        u
      ),
      "act",
      6
    );
  const rep = (i: number, u: number, cls: string) =>
    dot(
      along(
        [
          [X[i] + 95, 148],
          [360, 66],
        ],
        u
      ),
      cls,
      6
    );
  let g = "";
  if (t < 0.15) g += cmd(0, seg(t, 0, 0.15));
  else if (t < 0.28) g += rep(0, seg(t, 0.15, 0.28), "bluebox");
  else if (t < 0.43) g += cmd(1, seg(t, 0.28, 0.43));
  else if (t < 0.62) g += rep(1, seg(t, 0.43, 0.62), "bluebox");
  else if (t < 0.85) g += cmd(0, seg(t, 0.62, 0.85));
  g += node(240, 20, 200, 44, "오케스트레이터", "cmp");
  X.forEach((x, i) => {
    g += node(
      x,
      150,
      150,
      44,
      NAMES[sv[i]] + " 서비스",
      i === 0 && t >= 0.85 ? "off" : "box"
    );
    g +=
      line(340, 66, x + 55, 148, "wire faint") +
      line(x + 95, 148, 360, 66, "wire faint");
  });
  g += text(610, 90, "명령", "sm hot") + text(610, 106, "응답", "sm blue");
  if (t >= 0.43) g += text(372, 112, "실패", "sm blue b");
  if (t >= 0.62)
    g +=
      arrow(340, 66, 100, 146, "wire hot") + text(120, 128, "환불", "sm hot b");
  return g;
}

/** 사가 A 가 쓴 중간 상태를 사가 B 가 읽은 뒤 A 의 보상으로 값이 뒤집혀 B 의 값만 틀려진다. */
function isolation(t: number): string {
  const state = t < 0.25 ? "—" : t < 0.75 ? "결제됨" : "환불됨";
  const lit = t >= 0.25 && t < 0.75;
  const stale = t >= 0.8;
  let g = "";
  if (t < 0.25)
    g += dot(
      along(
        [
          [105, 125],
          [340, 125],
        ],
        seg(t, 0, 0.25)
      ),
      "act",
      6
    );
  else if (t >= 0.3 && t < 0.5)
    g += dot(
      along(
        [
          [340, 125],
          [575, 125],
        ],
        seg(t, 0.3, 0.5)
      ),
      "bluebox",
      6
    );
  else if (t >= 0.55 && t < 0.75)
    g += dot(
      along(
        [
          [105, 125],
          [340, 125],
        ],
        seg(t, 0.55, 0.75)
      ),
      "act",
      6
    );
  g += node(40, 100, 130, 50, "사가 A") + node(510, 100, 130, 50, "사가 B");
  g +=
    rect(265, 100, 150, 50, lit ? "act" : t < 0.25 ? "box" : "off", 6) +
    text(340, 130, "결제 상태 " + state, lit ? "b inv" : "b");
  g +=
    arrow(172, 125, 263, 125, "wire") + arrow(417, 125, 508, 125, "wire faint");
  if (t >= 0.5)
    g +=
      rect(520, 170, 110, 30, stale ? "cmp" : "box", 6) +
      text(575, 190, "읽은 값 결제됨", stale ? "sm b hot" : "sm b");
  if (stale) g += text(575, 220, "✕ 틀린 값", "b hot");
  return g;
}

export const viz: NetViz = {
  title: "분산 트랜잭션 대신 사가",
  label:
    "주문, 결제, 재고 서비스에 걸친 작업을 로컬 트랜잭션의 연속과 보상 트랜잭션으로 처리하는 사가, 이벤트로 이어지는 코레오그래피와 중앙 오케스트레이터가 지시하는 오케스트레이션의 비교, 격리성이 없어 생기는 중간 상태 읽기",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    return [
      sc(
        10,
        "사가는 분산 트랜잭션 하나를 로컬 트랜잭션의 연속으로 쪼개고 단계마다 메시지나 이벤트로 다음 단계를 촉발합니다.",
        chain,
        100
      ),
      sc(
        12,
        "T2 가 실패하면 점이 거꾸로 돌아가 T1 결제가 환불로 되돌려지고 주문이 취소됩니다.",
        compensate,
        100
      ),
      sc(
        10,
        "코레오그래피는 중앙 조정자 없이 이벤트가 서비스 사이를 돕니다.",
        choreo,
        100
      ),
      sc(
        16,
        "오케스트레이션은 중앙 오케스트레이터가 명령을 보내고 응답에 따라 보상을 지시합니다.",
        orch,
        100
      ),
      sc(
        10,
        "격리성이 없어서 사가 B 가 읽은 중간 상태가 사가 A 의 보상으로 뒤집힐 수 있습니다.",
        isolation,
        100
      ),
    ];
  },
};
