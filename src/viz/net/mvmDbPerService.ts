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

/** 결제가 주문 데이터를 얻으려면 주문 API 로 들어가 주문 DB 를 다녀와야 한다. */
function viaApi(t: number): string {
  let g =
    node(90, 30, 130, 40, "주문 서비스") +
    node(460, 30, 130, 40, "결제 서비스");
  g += arrow(458, 50, 224, 50, "wire hot") + text(341, 42, "API", "sm hot");
  g += arrow(155, 72, 155, 150, "wire") + arrow(525, 72, 525, 150, "wire");
  g += rect(90, 152, 130, 44, "soft", 6) + text(155, 178, "주문 데이터", "b");
  g += rect(460, 152, 130, 44, "soft", 6) + text(525, 178, "결제 데이터", "b");
  g += text(155, 216, "비공개", "sm mut") + text(525, 216, "비공개", "sm mut");
  const way: [number, number][] = [
    [460, 50],
    [222, 50],
    [160, 74],
    [155, 174],
  ];
  if (t < 0.5) g += dot(along(way, seg(t, 0, 0.5)), "act", 6);
  else g += dot(along([...way].reverse(), seg(t, 0.5, 1)), "bluebox", 6);
  return g;
}

/** 주문·결제 칩이 테이블, 스키마, 서버 칸으로 떨어져 들어가고 서버는 둘로 갈라지며 운영 부담 막대가 달라진다. */
function levels(t: number): string {
  let g = "";
  const cols = [30, 250, 470];
  ["서비스별 비공개 테이블", "서비스별 스키마", "서비스별 DB 서버"].forEach(
    (s, i) => {
      g += text(cols[i] + 90, 30, s, "b");
    }
  );
  const u = seg(t, 0.5, 0.7);
  g +=
    rect(30, 50, 180, 120, "panel", 6) +
    text(120, 164, "DB 서버 1대", "sm mut");
  g +=
    rect(250, 50, 180, 120, "panel", 6) +
    text(340, 164, "DB 서버 1대", "sm mut");
  g += rect(262, 84, 70, 70, "soft", 6) + rect(348, 84, 70, 70, "soft", 6);
  g +=
    rect(470, 50, lerp(180, 85, u), 120, "panel", 6) +
    text(lerp(560, 512, u), 164, "서버 1", "sm mut");
  if (u >= 1)
    g +=
      rect(570, 50, 85, 120, "panel", 6) + text(612, 164, "서버 2", "sm mut");
  const chip = (x: number, y: number, s: string, cls: string) =>
    rect(x, y, 66, 30, cls, 6) + text(x + 33, y + 19, s, "sm inv");
  const spots = [
    [42, 128],
    [264, 350],
    [480, lerp(570, 577, u)],
  ];
  spots.forEach(([a, b], i) => {
    const y = lerp(
      40,
      i === 1 ? 104 : 100,
      seg(t, 0.04 + i * 0.12, 0.28 + i * 0.12)
    );
    g += chip(a, y, "주문", "act") + chip(b, y, "결제", "bluebox");
  });
  const burden = [0.2, 0.2, 0.85];
  cols.forEach((x, i) => {
    g +=
      text(x, 196, "운영 부담 (예시)", "sm mut", "start") +
      bar(
        x,
        204,
        180,
        10,
        seg(t, 0.75, 1) * burden[i],
        i < 2 ? "bluebox" : "act"
      );
  });
  return g;
}

/** 결제의 쿼리는 주문 DB 사용자 앞에서 막혀 되돌아가고, 주문 API 를 거친 요청은 통과한다. */
function guard(t: number): string {
  let g = "";
  if (t < 0.25)
    g += dot(
      along(
        [
          [142, 170],
          [222, 100],
        ],
        seg(t, 0, 0.25)
      ),
      "act",
      6
    );
  else if (t < 0.45)
    g += dot(
      along(
        [
          [222, 100],
          [142, 170],
        ],
        seg(t, 0.25, 0.45)
      ),
      "act",
      6
    );
  if (t >= 0.45 && t < 0.65)
    g += dot(
      along(
        [
          [80, 150],
          [80, 50],
        ],
        seg(t, 0.45, 0.65)
      ),
      "bluebox",
      6
    );
  else if (t >= 0.65)
    g += dot(
      along(
        [
          [80, 50],
          [295, 65],
          [448, 65],
        ],
        seg(t, 0.65, 1)
      ),
      "bluebox",
      6
    );
  g +=
    node(20, 30, 120, 40, "주문 서비스") +
    node(20, 150, 120, 40, "결제 서비스");
  g += arrow(80, 148, 80, 72, "wire faint");
  g +=
    rect(230, 30, 130, 70, "box", 6) +
    rect(230, 30, 130, 70, "cmp", 6) +
    text(295, 62, "주문 DB 사용자", "b hot") +
    text(295, 84, "grant 허용", "sm mut");
  g += arrow(362, 65, 448, 65, "wire faint");
  g += node(450, 30, 140, 70, "주문 테이블", "soft");
  g += line(142, 170, 226, 98, "wire dash");
  if (t >= 0.2 && t < 0.45) g += text(205, 128, "grant 없음", "sm hot b");
  g += text(200, 200, "직접 접근", "sm mut") + text(60, 118, "API", "sm hot");
  return g;
}

/** 조인 쿼리가 DB 둘로 갈라져 따로 돌아오고, 둘에 걸친 트랜잭션은 끊긴다. */
function limits(t: number): string {
  let g = node(280, 20, 120, 40, "조인 쿼리", t < 0.9 ? "box" : "off");
  g +=
    node(90, 170, 130, 44, "주문 DB", "soft") +
    node(460, 170, 130, 44, "결제 DB", "soft");
  g +=
    arrow(300, 62, 160, 168, "wire faint") +
    arrow(380, 62, 520, 168, "wire faint");
  const go = seg(t, 0, 0.35);
  const back = seg(t, 0.35, 0.65);
  [
    [160, 168],
    [520, 168],
  ].forEach(([x, y], i) => {
    if (go < 1) g += dot([lerp(340, x, go), lerp(62, y, go)], "act", 6);
    else if (back < 1)
      g += dot(
        [lerp(x, 340, back), lerp(y, 62, back)],
        i ? "bluebox" : "act",
        6
      );
  });
  g += line(224, 192, 456, 192, "wire dash");
  const cut = seg(t, 0.65, 1);
  if (cut > 0)
    g +=
      text(340, 186, "✕", "b hot") +
      text(340, 214, "트랜잭션 어려움", "sm hot");
  if (back >= 1) g += text(340, 110, "조인 어려움", "b hot");
  return g;
}

export const viz: NetViz = {
  title: "서비스마다 데이터를 소유합니다",
  label:
    "서비스의 비공개 데이터를 자기 API 로만 얻는 흐름, 비공개 테이블과 스키마와 DB 서버 세 가지 격리 수준, 결제 서비스의 직접 쿼리가 DB 사용자 권한에서 막히는 과정, 조인과 트랜잭션이 DB 둘에 걸쳐 끊기는 모습",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      sc(
        14,
        "결제가 주문 데이터를 얻으려면 주문 API 를 거쳐야 합니다.",
        viaApi,
        100
      ),
      sc(
        18,
        "격리 수준이 테이블에서 스키마, DB 서버로 갈수록 데이터가 더 멀리 갈라집니다.",
        levels,
        100
      ),
      sc(
        14,
        "결제의 직접 쿼리는 주문 DB 사용자의 grant 에서 막히고 주문 API 를 거친 요청만 통과합니다.",
        guard,
        100
      ),
      sc(
        14,
        "DB 가 갈라지면 조인과 여러 서비스에 걸친 트랜잭션이 어려워집니다.",
        limits,
        100
      ),
    ];
  },
};
