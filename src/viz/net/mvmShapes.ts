import {
  arrow,
  lerp,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, bar, dot, node, sc, seg } from "./mvmKit.ts";

const NAMES = ["주문", "결제", "재고"];
const X = [90, 290, 490];

/** 한 프로세스에 모듈 셋과 DB 하나. 요청 점이 함수 호출로 모듈을 지나고 쓰기가 커밋 한 번으로 모인다. */
function request(t: number): string {
  const cur = Math.min(2, Math.floor(seg(t, 0, 0.6) * 3));
  let g =
    rect(40, 20, 600, 170, "panel", 8) +
    text(60, 44, "프로세스 1개", "h", "start");
  if (t < 0.6)
    g += dot(
      along(
        [
          [60, 100],
          [140, 100],
          [340, 100],
          [540, 100],
        ],
        seg(t, 0, 0.6)
      ),
      "act",
      7
    );
  else if (t < 0.9)
    X.forEach(x => {
      const u = seg(t, 0.6, 0.9);
      g += dot([lerp(x + 50, 340, u), lerp(125, 222, u)], "bluebox", 5);
    });
  X.forEach((x, i) => {
    g += node(x, 80, 100, 40, NAMES[i], t < 0.6 && i === cur ? "cmp" : "box");
    g += line(x + 50, 120, 340, 223, "wire faint");
  });
  g += arrow(190, 100, 288, 100, "wire") + arrow(390, 100, 488, 100, "wire");
  g +=
    text(240, 92, "함수 호출", "sm mut") + text(440, 92, "함수 호출", "sm mut");
  g += node(240, 225, 200, 40, "DB 1개", t >= 0.9 ? "cmp" : "box");
  if (t >= 0.9) g += text(470, 250, "커밋 ×1", "b hot", "start");
  return g;
}

/** 주문 모듈만 고쳐도 배포 막대가 프로세스 전체를 훑고 모듈 셋이 함께 재시작한다. */
function redeploy(t: number): string {
  const u = seg(t, 0.25, 0.85);
  let g =
    rect(40, 20, 600, 170, t >= 0.25 && t < 0.9 ? "cmp" : "panel", 8) +
    text(60, 44, "프로세스 1개", "h", "start");
  X.forEach((x, i) => {
    const down = t >= 0.25 && t < 0.9 && x + 50 < 60 + 560 * u + 40;
    g += node(
      x,
      70,
      100,
      40,
      NAMES[i],
      down ? "off" : i === 0 && t < 0.25 ? "act" : "box"
    );
  });
  if (t < 0.25) g += text(140, 62, "수정", "sm hot");
  g +=
    bar(60, 140, 560, 14, u) + text(60, 172, "전체 재배포", "sm hot", "start");
  if (t >= 0.9) g += text(620, 172, "모듈 3개 모두 재시작", "sm b", "end");
  return g;
}

/** 직접 참조는 막혀 되돌아오고, 점은 공개 인터페이스까지 이어진 경로를 따라 들어간다. 쓰기는 자기 스키마로만 떨어진다. */
function modular(t: number): string {
  const mx = [60, 265, 470];
  const arrived = t >= 0.7;
  let g =
    rect(40, 15, 600, 262, "panel", 8) +
    text(60, 38, "프로세스 1개", "h", "start");
  mx.forEach((x, i) => {
    g += node(x, 52, 150, 66, NAMES[i] + " 모듈");
    g +=
      rect(x + 35, 118, 80, 16, i === 1 && arrived ? "bluebox" : "act", 3) +
      text(x + 75, 130, "인터페이스", "sm inv");
    g +=
      rect(x + 15, 215, 120, 36, "soft", 6) +
      text(x + 75, 238, "스키마 " + (i + 1), "sm b");
  });
  if (t >= 0.2) g += text(238, 98, "✕", "b hot");
  if (t >= 0.35)
    g +=
      line(200, 104, 200, 150, "wire faint") +
      line(200, 150, 340, 150, "wire faint") +
      line(340, 150, 340, 138, "wire faint");
  if (t < 0.2)
    g += dot(
      along(
        [
          [135, 104],
          [255, 104],
        ],
        seg(t, 0, 0.2)
      )
    );
  else if (t < 0.35)
    g += dot(
      along(
        [
          [255, 104],
          [135, 104],
        ],
        seg(t, 0.2, 0.35)
      )
    );
  else if (t < 0.75)
    g += dot(
      along(
        [
          [135, 104],
          [200, 104],
          [200, 150],
          [340, 150],
          [340, 138],
        ],
        seg(t, 0.35, 0.7)
      )
    );
  else
    mx.forEach(x => {
      const u = seg(t, 0.75, 1);
      g += dot([x + 75, lerp(138, 213, u)], "bluebox", 5);
    });
  return g;
}

/** 호출이 네트워크를 건너 서비스마다 지연이 쌓이고, 쓰기는 서비스별 DB 에서 따로 커밋된다. */
function network(t: number): string {
  let g = "";
  const sx = [40, 265, 490];
  const hop = [seg(t, 0.05, 0.4), seg(t, 0.4, 0.75)];
  if (t < 0.75)
    g += dot(
      along(
        [
          [115, 55],
          [340, 55],
          [565, 55],
        ],
        seg(t, 0.05, 0.75)
      ),
      "act",
      7
    );
  if (t >= 0.75 && t < 0.9)
    sx.forEach(x => {
      g += dot([x + 75, lerp(84, 160, seg(t, 0.75, 0.9))], "bluebox", 5);
    });
  sx.forEach((x, i) => {
    g += node(x, 30, 150, 50, NAMES[i] + " 서비스");
    g += arrow(x + 75, 82, x + 75, 160, "wire faint");
    g += node(
      x + 20,
      162,
      110,
      36,
      NAMES[i] + " DB",
      t >= 0.85 ? "cmp" : "soft"
    );
  });
  g +=
    arrow(192, 55, 263, 55, "wire hot") + arrow(417, 55, 488, 55, "wire hot");
  g +=
    text(228, 46, "네트워크", "sm hot") + text(452, 46, "네트워크", "sm hot");
  g +=
    text(40, 118, "지연", "sm mut", "start") +
    bar(75, 108, 120, 10, hop[0], "bluebox");
  g += bar(300, 108, 120, 10, hop[1], "bluebox");
  if (t >= 0.85) g += text(340, 232, "커밋 ×3", "b hot");
  return g;
}

/** 주문만 v1 에서 v2 로 배포되고, 결제만 인스턴스가 늘어난다. */
function independent(t: number): string {
  let g = "";
  const sx = [40, 265, 490];
  const u = seg(t, 0.05, 0.45);
  sx.forEach((x, i) => {
    const n = i === 1 ? 1 + (t >= 0.65 ? 1 : 0) + (t >= 0.85 ? 1 : 0) : 1;
    for (let k = n - 1; k >= 0; k--)
      g += rect(x + k * 8, 40 - k * 8, 150, 60, "box", 6);
    const v2 = i === 0 && t >= 0.45;
    g += rect(
      x + (n - 1) * 8,
      40 - (n - 1) * 8,
      150,
      60,
      i === 0 && u > 0 ? (v2 ? "act" : "cmp") : "box",
      6
    );
    g += text(
      x + 75 + (n - 1) * 8,
      74 - (n - 1) * 8,
      NAMES[i] + " " + (v2 ? "v2" : "v1"),
      v2 ? "b inv" : "b"
    );
    g += arrow(x + 75, 122, x + 75, 160, "wire faint");
    g += node(x + 20, 162, 110, 36, NAMES[i] + " DB", "soft");
  });
  g += bar(40, 106, 150, 10, u) + text(200, 116, "배포", "sm hot", "start");
  if (t >= 0.65) g += text(340, 232, "결제 ×" + (t >= 0.85 ? 3 : 2), "b hot");
  return g;
}

export const viz: NetViz = {
  title: "모놀리스, 모듈러 모놀리스, 마이크로서비스의 구조",
  label:
    "모놀리스는 프로세스 하나와 DB 하나에 커밋 한 번이고 배포도 통째이며, 모듈러 모놀리스는 인터페이스로만 호출하고 스키마를 나누며, 마이크로서비스는 서비스마다 DB 를 갖고 네트워크로 호출하며 따로 배포하고 확장하는 구조",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      sc(
        12,
        "모놀리스는 요청이 함수 호출로 모듈을 지나 DB 하나에 커밋 한 번으로 끝납니다.",
        request
      ),
      sc(
        10,
        "주문 모듈 하나만 고쳐도 프로세스 전체를 다시 배포합니다.",
        redeploy
      ),
      sc(
        16,
        "모듈러 모놀리스는 공개된 인터페이스로만 호출하고 모듈마다 자기 스키마에만 씁니다.",
        modular
      ),
      sc(
        12,
        "마이크로서비스는 호출이 네트워크를 건너고 서비스마다 자기 DB 에 따로 커밋합니다.",
        network
      ),
      sc(
        12,
        "서비스마다 따로 움직여서 주문만 v2 로 배포하고 결제만 인스턴스를 늘립니다.",
        independent
      ),
    ];
  },
};
