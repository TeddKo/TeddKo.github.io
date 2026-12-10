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

const NODES = ["A", "B", "C", "D"];
const NX = [30, 210, 390, 570];

/** 같은 호출이 프로세스 안에서는 바로 끝나고, 원격에서는 지연 막대가 찬 뒤에야 도착한다. */
function localRemote(t: number): string {
  const lu = seg(t, 0, 0.25);
  const ru = seg(t, 0.05, 0.95);
  let g =
    rect(40, 30, 280, 130, "panel", 6) + text(180, 52, "프로세스 내 호출", "b");
  g += rect(360, 30, 280, 130, "cmp", 6) + text(500, 52, "원격 호출", "b hot");
  g +=
    node(60, 80, 80, 36, "함수") +
    node(220, 80, 80, 36, "함수") +
    arrow(142, 98, 218, 98, "wire");
  g +=
    node(380, 80, 80, 36, "서비스") +
    node(540, 80, 80, 36, "서비스") +
    arrow(462, 98, 538, 98, "wire hot");
  g +=
    text(380, 142, "지연", "sm hot", "start") +
    bar(410, 133, 200, 10, ru, "act");
  g += dot(
    along(
      [
        [142, 98],
        [218, 98],
      ],
      lu
    ),
    "act",
    6
  );
  g += dot(
    along(
      [
        [462, 98],
        [538, 98],
      ],
      ru
    ),
    "act",
    6
  );
  if (lu >= 1) g += text(260, 142, "도착", "sm b");
  if (ru >= 1) g += text(580, 70, "도착", "sm b hot");
  return g;
}

/** 잘게 쪼갠 호출은 왕복이 쌓이고, 굵은 호출은 한 번에 끝난다. */
function coarse(t: number): string {
  const trips = Math.min(5, Math.floor(t * 5 + 0.0001));
  const f = (t * 5) % 1;
  const x = trips >= 5 ? 120 : lerp(120, 560, f < 0.5 ? f * 2 : 2 - 2 * f);
  const bu = seg(t, 0, 0.2);
  const bx = lerp(120, 560, bu < 0.5 ? bu * 2 : 2 - 2 * bu);
  let g = text(340, 28, "잘게 쪼갠 호출 · 왕복 " + trips, "b");
  g +=
    node(40, 40, 80, 40, "호출") +
    node(560, 40, 80, 40, "서비스") +
    line(122, 60, 558, 60, "wire faint");
  g += dot([x, 60], "act", 5);
  g += text(340, 128, "굵은 호출 · 왕복 " + (bu >= 1 ? 1 : 0), "b");
  g +=
    node(40, 140, 80, 40, "호출") +
    node(560, 140, 80, 40, "서비스") +
    line(122, 160, 558, 160, "wire faint");
  g += dot([bx, 160], "bluebox", 12);
  g += text(640, 214, "예시", "sm mut", "end");
  return g;
}

/** 한 호출이 느려지거나, 응답 없이 기다리거나, 중간에 끊긴다. */
function failures(t: number): string {
  let g = "";
  const rows = [
    { y: 56, t: "느려짐" },
    { y: 116, t: "응답 없음" },
    { y: 176, t: "끊김" },
  ];
  rows.forEach((r, i) => {
    g +=
      node(40, r.y - 18, 80, 36, "호출") +
      node(
        560,
        r.y - 18,
        80,
        36,
        "서비스 C",
        i === 1 && t >= 0.3 ? "off" : "box"
      );
    g +=
      line(122, r.y, 558, r.y, "wire faint") +
      text(340, r.y - 12, r.t, "sm hot b");
  });
  g += dot([lerp(122, 558, seg(t, 0, 0.95)), 56], "act", 6);
  g += dot([lerp(122, 558, seg(t, 0, 0.3)), 116], "act", 6);
  g +=
    text(262, 133, "대기", "sm mut", "end") +
    bar(280, 124, 120, 8, seg(t, 0.35, 1), "act");
  if (t < 0.5) g += dot([lerp(122, 340, seg(t, 0, 0.5)), 176], "act", 6);
  else g += text(340, 181, "✕", "b hot");
  return g;
}

/** C 가 느려지면 C 를 기다리는 B 에 요청이 쌓이고, 서킷 브레이커가 열리면 새 요청은 곧바로 실패로 돌아온다. */
function cascade(t: number): string {
  let g = "";
  NX.forEach((x, i) => {
    g +=
      rect(x, 130, 90, 44, i === 2 ? "act" : "box", 6) +
      text(x + 45, 157, "서비스 " + NODES[i], i === 2 ? "b inv" : "b");
    if (i < 3) g += arrow(x + 92, 152, x + 178, 152, "wire");
  });
  const k = Math.min(5, Math.floor(seg(t, 0, 0.6) * 6));
  for (let i = 0; i < k; i++) g += dot([255, 116 - i * 13], "act", 6);
  if (t < 0.6)
    g += dot(
      along(
        [
          [120, 152],
          [210, 152],
        ],
        (seg(t, 0, 0.6) * 6) % 1
      ),
      "act",
      6
    );
  g +=
    bar(390, 186, 90, 10, seg(t, 0, 0.6), "act") +
    text(435, 212, "대기", "sm hot");
  if (t >= 0.6) {
    g +=
      rect(338, 128, 14, 48, "act", 3) +
      text(345, 120, "서킷 브레이커", "sm hot b") +
      text(640, 236, "예시", "sm mut", "end");
    const a = seg(t, 0.6, 0.8);
    const b = seg(t, 0.75, 0.95);
    [a, b].forEach(u => {
      if (u > 0 && u < 1)
        g += dot(
          along(
            [
              [120, 152],
              [210, 152],
              [120, 152],
            ],
            u
          ),
          "bluebox",
          6
        );
    });
    if (a >= 0.5) g += text(165, 142, "실패", "sm blue b");
  }
  return g;
}

/** 같은 상관 ID 가 서비스를 따라가며 서비스마다 로그 칩이 남고, 서비스별 지표 막대로 가장 느린 곳이 드러난다. */
function trace(t: number): string {
  const run = seg(t, 0, 0.55);
  const cx = [75, 255, 435, 615];
  const heights = [0.25, 0.3, 1, 0.2];
  let g = "";
  NX.forEach((x, i) => {
    g += node(
      x,
      24,
      90,
      34,
      "서비스 " + NODES[i],
      run >= i / 3 - 0.001 && t > 0 ? "cmp" : "box"
    );
  });
  g += line(75, 80, 615, 80, "wire faint");
  g +=
    text(lerp(75, 615, run), 70, "req-7f3", "mono sm hot") +
    dot([lerp(75, 615, run), 80], "act", 6);
  cx.forEach((x, i) => {
    const u = seg(t, 0.2 + i * 0.15, 0.4 + i * 0.15);
    if (u > 0.02) {
      g +=
        rect(x - 36, 96, 72, 16, "soft", 4) +
        text(x, 108, "req-7f3", "mono sm mut");
      g += rect(
        x - 18,
        215 - 100 * heights[i] * u,
        36,
        100 * heights[i] * u,
        i === 2 ? "act" : "bluebox",
        3
      );
    }
  });
  g += text(40, 236, "로그 · 지표 (예시)", "sm mut", "start");
  return g;
}

export const viz: NetViz = {
  title: "네트워크는 실패하고, 실패는 보이지 않으면 고치기 어렵습니다",
  label:
    "함수 호출과 원격 호출의 지연 차이, 잘게 쪼갠 호출과 굵은 호출의 왕복 횟수, 호출이 느려지거나 응답이 없거나 끊기는 모습, 느린 서비스 앞에 요청이 쌓이고 서킷 브레이커가 여는 과정, 상관 ID 로 요청 하나를 따라가며 느린 구간을 찾는 관측",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    return [
      sc(
        10,
        "같은 호출이 프로세스 안에서는 바로 끝나고 원격에서는 지연이 붙습니다.",
        localRemote,
        100
      ),
      sc(
        25,
        "원격 호출은 왕복마다 비용이 들어서 호출 횟수를 줄이는 굵은 호출이 유리해집니다.",
        coarse,
        60
      ),
      sc(
        10,
        "서비스 사이의 호출은 느려지거나 응답이 없거나 중간에 끊길 수 있습니다.",
        failures,
        100
      ),
      sc(
        12,
        "C 가 느려지면 C 를 기다리는 B 에 요청이 쌓이고, 서킷 브레이커 같은 장치가 열리면 새 요청은 곧바로 실패합니다.",
        cascade,
        100
      ),
      sc(
        14,
        "상관 ID 로 요청 하나를 서비스들에 걸쳐 따라가고 서비스별 지표와 로그를 모으면 느린 곳이 드러납니다.",
        trace,
        100
      ),
    ];
  },
};
