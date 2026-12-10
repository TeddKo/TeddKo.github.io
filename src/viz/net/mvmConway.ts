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

/** 팀 사이의 연결이 그대로 아래 시스템 모듈 사이의 연결로 옮겨 간다. */
function mirror(t: number): string {
  const xs = [140, 290, 440];
  const u = seg(t, 0.15, 0.5);
  let g =
    text(40, 56, "조직", "sm mut b", "start") +
    text(40, 176, "시스템", "sm mut b", "start");
  xs.forEach((x, i) => (g += node(x, 36, 100, 40, "팀 " + (i + 1))));
  g += arrow(242, 56, 288, 56, "wire") + arrow(392, 56, 438, 56, "wire");
  if (t >= 0.15 && t < 0.5)
    xs.forEach(x => (g += dot([x + 50, lerp(78, 150, u)], "act", 6)));
  if (t >= 0.5)
    xs.forEach(
      (x, i) => (g += node(x, 150, 100, 40, "서비스 " + (i + 1), "cmp"))
    );
  if (t >= 0.7)
    g +=
      arrow(242, 170, 288, 170, "wire hot") +
      arrow(392, 170, 438, 170, "wire hot");
  return g;
}

/** 기능 하나가 기술 계층별 팀 세 곳을 차례로 거치며 팀마다 기다린다. */
function layered(t: number): string {
  const xs = [140, 350, 560];
  const k = Math.min(2, Math.floor(t * 3));
  const local = t * 3 - k;
  const there = local >= 0.5;
  const x = lerp(k ? xs[k - 1] : 30, xs[k], seg(local, 0, 0.5));
  let g = "";
  ["프런트엔드 팀", "서버 팀", "DB 팀"].forEach((s, i) => {
    const lit = i < k || (i === k && there);
    g += node(60 + i * 210, 50, 160, 50, s, lit ? "cmp" : "box");
    const fill = i < k ? 1 : i === k ? seg(local, 0.5, 1) : 0;
    g += bar(60 + i * 210, 112, 160, 8, fill, "act");
  });
  g += dot([x, 150], "act", 8) + text(x, 176, "기능", "sm b");
  g += text(340, 212, "조율 ×" + (k + (there ? 1 : 0)), "b hot");
  return g;
}

/** 같은 기능이 교차 기능 팀 하나 안에서 화면, 서버, DB 를 지나 바로 배포된다. */
function crossFn(t: number): string {
  let g = "";
  const pts: [number, number][] = [
    [30, 76],
    [92, 76],
    [142, 76],
    [192, 76],
    [217, 76],
    [217, 150],
    [540, 188],
  ];
  const u = seg(t, 0, 0.85);
  const reach = [0.106, 0.191, 0.277];
  ["주문", "결제", "재고"].forEach((s, i) => {
    g +=
      rect(60 + i * 210, 30, 160, 100, i === 0 ? "cmp" : "panel", 6) +
      text(140 + i * 210, 50, s + " 팀", "b" + (i === 0 ? " hot" : ""));
    ["화면", "서버", "DB"].forEach((m, j) => {
      const lit = i === 0 && u >= reach[j] - 0.001;
      g +=
        rect(70 + i * 210 + j * 50, 70, 44, 36, lit ? "act" : "box", 4) +
        text(92 + i * 210 + j * 50, 93, m, lit ? "sm b inv" : "sm b");
    });
  });
  g += node(540, 170, 100, 36, "배포됨", t >= 0.85 ? "cmp" : "soft");
  g += dot(along(pts, u), "act", 6);
  return g;
}

/** 서비스 열 개가 하나씩 팀 1 로 날아와 쌓이고 팀 부하 막대가 차올라 과부하 색이 된다. */
function tenServices(t: number): string {
  const slot = (i: number): [number, number] => [
    220 + (i % 5) * 80,
    50 + Math.floor(i / 5) * 90,
  ];
  const land = (i: number) => seg(t, i * 0.085, i * 0.085 + 0.15);
  const n = Array.from({ length: 10 }, (_, i) => i).filter(
    i => land(i) >= 1
  ).length;
  let g = "";
  for (let i = 0; i < 10; i++) {
    const [x, y] = slot(i);
    const u = land(i);
    if (u >= 1)
      g +=
        line(160, 110, x + 30, y + 15, "wire faint") +
        node(x, y, 60, 30, "서비스");
    else if (u > 0)
      g += node(lerp(160, x, u), lerp(100, y, u), 60, 30, "서비스");
  }
  g +=
    rect(50, 85, 110, 50, n >= 10 ? "act" : "box", 6) +
    text(105, 114, "팀 1", n >= 10 ? "b inv" : "b");
  g += bar(50, 146, 110, 10, n / 10, "act");
  g += text(105, 184, "서비스 ×" + n, "b hot");
  return g;
}

/** 팀 네 곳의 변경이 서비스 하나의 배포 문 앞에 줄을 선다. */
function fourTeams(t: number): string {
  let g = node(480, 80, 130, 56, "서비스", t >= 0.9 ? "off" : "box");
  g += rect(428, 62, 10, 92, "act", 3) + text(433, 52, "배포", "sm hot b");
  for (let k = 0; k < 4; k++) {
    const y = 42 + k * 40;
    g += node(30, y - 15, 70, 30, "팀 " + (k + 1));
    const u = seg(t, k * 0.12, k * 0.12 + 0.4);
    if (u > 0)
      g += dot([lerp(110, 395, u), lerp(y, 70 + k * 24, u)], "bluebox", 7);
  }
  if (t >= 0.9) g += text(545, 170, "대기 ×4", "b hot");
  return g;
}

export const viz: NetViz = {
  title: "아키텍처는 조직의 모양을 따라갑니다",
  label:
    "조직의 연결이 시스템의 연결로 옮겨 가는 콘웨이 법칙, 기술 계층별 팀을 거치는 기능과 교차 기능 팀 안에서 끝나는 기능, 팀 하나에 서비스 열 개가 쌓이는 경우와 서비스 하나를 팀 네 곳이 고쳐 배포가 줄을 서는 경우",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      sc(10, "팀 사이의 연결이 서비스 사이의 연결로 옮겨 갑니다.", mirror, 100),
      sc(
        18,
        "기술 계층별 팀에서는 기능 하나가 팀 세 곳을 차례로 거치며 기다립니다.",
        layered,
        100
      ),
      sc(
        12,
        "비즈니스 역량 단위의 교차 기능 팀은 같은 기능을 팀 하나 안에서 끝내는 쪽을 지향합니다.",
        crossFn,
        100
      ),
      sc(20, "팀 하나에 서비스 열 개가 쌓입니다.", tenServices, 80),
      sc(
        10,
        "서비스 하나의 배포 앞에 팀 네 곳의 변경이 줄을 섭니다.",
        fourTeams,
        100
      ),
    ];
  },
};
