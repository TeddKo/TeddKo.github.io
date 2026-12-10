import {
  arrow,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const chip = (x: number, y: number, w: number, s: string, cls = "box") =>
  rect(x - w / 2, y - 11, w, 22, cls, 6) +
  text(x, y + 4, s, cls === "act" ? "sm b inv" : "sm b");

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const FEATURES = [
  "DTD",
  "엔티티 선언",
  "외부 엔티티 참조",
  "네임스페이스",
  "스키마 검증",
];

function parser(k: number): string {
  const x = k <= 2 ? lerp(70, 150, k / 2) : 150;
  const lit = k - 3;
  const hot = k >= 8;
  let g =
    text(16, 28, "XML 파서가 처리할 것", "h", "start") +
    rect(200, 40, 280, 170, hot ? "cmp" : "panel", 8) +
    text(340, 58, "XML 파서", "sm mut");
  FEATURES.forEach((f, i) => {
    g +=
      rect(215, 70 + i * 28, 250, 24, i === lit ? "act" : "box", 6) +
      text(340, 87 + i * 28, f, i === lit ? "b sm inv" : "b sm");
  });
  g += chip(x, 125, 80, "XML 입력", "cmp");
  if (hot)
    g +=
      arrow(600, 70, 484, 90, "wire hot") +
      arrow(600, 125, 484, 125, "wire hot") +
      arrow(600, 180, 484, 160, "wire hot") +
      text(600, 212, "공격 표면", "b hot");
  return g;
}

const TARGETS = ["로컬 파일 노출", "SSRF", "서비스 거부"];
const TY = [44, 108, 172];

function xxe(k: number): string {
  const x = lerp(70, 125, clamp(k / 3));
  const fly = clamp((k - 3) / 3);
  let g =
    text(16, 28, "XXE (XML External Entity)", "h", "start") +
    rect(190, 95, 110, 60, k >= 4 ? "cmp" : "box", 6) +
    text(245, 130, "파서", "b");
  TARGETS.forEach((t, i) => {
    g +=
      rect(470, TY[i], 170, 36, k >= 8 ? "act" : k >= 7 ? "cmp" : "box", 6) +
      text(555, TY[i] + 23, t, k >= 8 ? "b inv" : "b");
    if (fly > 0 && fly < 1)
      g += `<circle cx="${lerp(300, 468, fly)}" cy="${lerp(125, TY[i] + 18, fly)}" r="6" class="act" />`;
  });
  return chip(x, 125, 100, "신뢰 불가 XML", "box") + g;
}

const grid = (k: number) => {
  const rows = k < 3 ? 0 : Math.min(10, Math.round((k - 2) * 1.25));
  const row = Math.min(10, k * 5);
  let g =
    text(16, 28, "billion laughs", "h", "start") +
    text(340, 28, "<lolz>&c;</lolz>", "mono b") +
    chip(70, 100, 70, "a = ha", "box") +
    arrow(108, 100, 160, 100, "wire hot") +
    text(134, 90, "×10", "mono sm hot") +
    arrow(310, 100, 384, 100, "wire hot") +
    text(347, 90, "×10", "mono sm hot");
  for (let i = 0; i < row; i++) g += rect(168 + i * 14, 94, 11, 12, "cmp", 2);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < 10; c++)
      g += rect(392 + c * 14, 56 + r * 14, 11, 11, "act", 2);
  g +=
    text(16, 228, "메모리", "sm b", "start") +
    rect(80, 215, 560, 18, "panel", 4) +
    rect(
      80,
      215,
      Math.max(1, lerp(0, 560, k / 10)),
      18,
      k >= 9 ? "act" : "cmp",
      4
    );
  return g;
};

function defense(k: number): string {
  const closed = k >= 4;
  const x1 = lerp(70, 440, clamp(k / 3));
  const x2 =
    k < 5
      ? 0
      : k <= 7
        ? lerp(70, 205, (k - 4) / 3)
        : lerp(205, 120, (k - 7) / 2);
  let g =
    text(16, 28, "방어", "h", "start") +
    text(250, 62, closed ? "DTD 끔" : "DTD 켬", closed ? "b hot" : "b mut") +
    rect(246, 75, 8, closed ? 100 : 28, "act", 3) +
    rect(246, closed ? 175 : 147, 8, closed ? 0 : 28, "act", 3) +
    rect(430, 90, 120, 70, k >= 3 && k < 4 ? "act" : "cmp", 8) +
    text(490, 108, "파서", k >= 3 && k < 4 ? "b inv" : "b");
  if (k < 4) g += chip(x1, 140, 70, "엔티티", "act");
  if (k >= 5) g += chip(x2, 140, 70, "엔티티", k >= 8 ? "off" : "act");
  return g;
}

function laneOut(k: number): string {
  const xml = k <= 4 ? lerp(70, 260, k / 4) : 350;
  const out = clamp((k - 5) / 4);
  let g =
    text(16, 54, "XML", "h hot", "start") +
    text(16, 164, "JSON", "h blue", "start");
  g +=
    rect(300, 40, 100, 60, "box", 6) +
    text(350, 55, "XML 파서", "b") +
    rect(300, 150, 100, 60, "box", 6) +
    text(350, 165, "JSON 파서", "b");
  if (k <= 4)
    g +=
      chip(xml, 80, 44, "&a;", "box") +
      chip(lerp(70, 260, k / 4), 190, 44, "&a;", "box");
  else {
    for (let i = 0; i < 4; i++)
      g += chip(lerp(350, 410 + i * 60, out), 80, 44, "&a;", "act");
    g += chip(lerp(350, 520, out), 190, 44, "&a;", "box");
  }
  return g;
}

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});
const fr = (n: number, fn: (k: number) => string) =>
  tween(n, t => fn(Math.round(t * n)));

export const viz: NetViz = {
  title: "XML 파서 공격 표면과 JSON",
  label:
    "XML 파서가 DTD 와 외부 엔티티를 처리해 XXE 와 billion laughs 가 생기는 과정, DTD 를 끄면 엔티티가 막히는 모습, 엔티티를 풀지 않는 JSON 파서",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      scene(
        fr(9, parser),
        "XML 파서가 처리할 기능이 많은 만큼 공격 표면도 넓습니다."
      ),
      scene(
        fr(8, xxe),
        "신뢰할 수 없는 XML 이 파서를 지나자 피해가 세 갈래로 퍼집니다."
      ),
      scene(
        fr(10, grid),
        "엔티티가 10배씩 펼쳐지는 동안 메모리 막대가 끝까지 찹니다."
      ),
      scene(
        fr(9, defense),
        "DTD 스위치를 끄자 엔티티 칩이 파서 앞에서 튕겨 나옵니다."
      ),
      scene(
        fr(9, laneOut),
        "같은 &a; 칩이 XML 파서에서는 불어나고 JSON 파서는 그대로 통과합니다."
      ),
    ];
  },
};
