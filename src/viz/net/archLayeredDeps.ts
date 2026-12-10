import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  path,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const NAMES = ["프레젠테이션", "도메인", "데이터 접근"];
const BX = 220;
const BW = 240;
const BH = 40;
const BY = [44, 116, 188];
const RAIL = BX + 22;
const cy = (i: number) => BY[i] + BH / 2;
const BOX = ["box", "box", "box"];

const sc = (steps: string[], caption: string, stepMs = 80): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

type St = {
  cls?: string[];
  dot?: [number, number];
  extra?: string;
  head?: string;
};

function stack(s: St): string {
  const cls = s.cls ?? BOX;
  let g = text(16, 24, s.head ?? "계층형 3계층", "h", "start");
  NAMES.forEach((n, i) => {
    g +=
      rect(BX, BY[i], BW, BH, cls[i], 6) +
      text(BX + BW / 2 + 10, BY[i] + 25, n, "b");
    if (i < 2)
      g += arrow(RAIL, BY[i] + BH + 2, RAIL, BY[i + 1] - 2, "wire ink");
  });
  g += s.extra ?? "";
  if (s.dot) g += circle(s.dot[0], s.dot[1], 7, "act");
  return g;
}

const lit = (x: number, y: number) =>
  BY.map((_, i) => (x >= BX && y >= cy(i) - 1 ? "cmp" : "box"));

const flow = moveAlong(
  [
    [BX - 30, cy(0)],
    [RAIL, cy(0)],
    [RAIL, cy(2)],
  ],
  12,
  (x, y) =>
    stack({
      dot: [x, y],
      cls: lit(x, y),
      extra: text(BX - 44, cy(0) + 4, "요청", "sm", "end"),
    })
);

const RX = BX + BW;
const skipPath =
  path(
    "M" + RX + " " + cy(0) + " H" + (RX + 60) + " V" + cy(2) + " H" + (RX + 8),
    "wire hot dash"
  ) +
  arrow(RX + 8, cy(2), RX + 2, cy(2), "wire hot") +
  text(RX + 72, cy(1) + 4, "간접 의존", "sm hot", "start");
const transitive = moveAlong(
  [
    [RX, cy(0)],
    [RX + 60, cy(0)],
    [RX + 60, cy(2)],
    [RX + 6, cy(2)],
  ],
  10,
  (x, y) =>
    stack({
      dot: [x, y],
      cls: ["cmp", "box", y >= cy(2) - 1 ? "cmp" : "box"],
      extra: skipPath,
    })
);

const CHIP_X = BX + BW - 66;
const chip = (x: number, label: string, cls: string, tcls = "sm") =>
  rect(x, BY[2] + 8, 56, 24, cls, 12) + text(x + 28, BY[2] + 24, label, tcls);
const swap = [
  ...tween(4, f =>
    stack({
      extra:
        chip(CHIP_X + 90 * f, "기술 A", "off", "sm mut") +
        (f > 0.4 ? chip(CHIP_X, "기술 B", "act", "sm inv") : ""),
      cls: ["box", "box", "cmp"],
    })
  ),
  ...moveAlong(
    [
      [RAIL, cy(2)],
      [RAIL, cy(0)],
    ],
    8,
    (x, y) =>
      stack({
        dot: [x, y],
        cls: BY.map((_, i) => (y <= cy(i) + 1 ? "cmp" : "box")),
        extra: chip(CHIP_X, "기술 B", "act", "sm inv"),
      })
  ),
];

const MX = [20, 190, 360, 530];
const MY = 88;
const MC = MY + 35;
const box = (i: number, y: number, cls = "box") =>
  rect(MX[i], y, 120, 70, cls, 6) +
  text(
    MX[i] + 60,
    y + 54,
    ["프레젠테이션", "도메인", "매퍼", "데이터 소스"][i],
    "b"
  );

type M = { my?: number; direct?: "on" | "x" | "off" | "gone"; grow?: number };
const mapperScene = (o: M) => {
  let g = text(16, 24, "매퍼를 둔 변형", "h", "start");
  g += rect(MX[2], MY, 120, 70, "soft", 6);
  g += box(0, MY) + box(1, MY) + box(3, MY);
  if (o.my !== undefined) g += box(2, o.my, o.my <= MY ? "cmp" : "box");
  g += arrow(142, MC, 188, MC, "wire ink");
  if (o.direct === "on" || o.direct === "x")
    g +=
      line(250, MY, 250, 62, "wire hot") +
      line(250, 62, 590, 62, "wire hot") +
      arrow(590, 62, 590, MY - 2, "wire hot");
  if (o.direct === "x")
    g +=
      line(414, 56, 426, 68, "wire hot") + line(414, 68, 426, 56, "wire hot");
  if (o.direct === "off")
    g +=
      line(250, MY, 250, 62, "wire faint dash") +
      line(250, 62, 590, 62, "wire faint dash") +
      line(590, 62, 590, MY, "wire faint dash");
  const gr = o.grow ?? 0;
  if (gr >= 0.25)
    g +=
      arrow(358, MC, lerp(358, 312, gr), MC, "wire hot") +
      arrow(482, MC, lerp(482, 528, gr), MC, "wire hot");
  g +=
    arrow(290, 250, 322, 250, "wire hot") +
    text(332, 254, "의존", "sm", "start");
  return g;
};
const mapper = [
  ...tween(2, () => mapperScene({ direct: "on" })),
  ...tween(6, f => mapperScene({ direct: "on", my: lerp(175, MY, f) })),
  ...tween(2, () => mapperScene({ direct: "x", my: MY })),
  ...tween(2, () => mapperScene({ direct: "off", my: MY })),
  ...tween(4, g => mapperScene({ direct: "gone", my: MY, grow: g })),
];

const SY = [84, 140, 196];
const split = (f: number, d = -1) => {
  let g = text(16, 24, "도메인 중심 모듈 분할", "h", "start");
  const a0 = lerp(40, 60, f);
  const a1 = lerp(640, 300, f);
  const b0 = lerp(640, 380, f);
  const b1 = lerp(640, 620, f);
  if (f >= 1)
    g +=
      rect(40, 44, 280, 204, "panel", 8) +
      text(180, 66, "주문 모듈(예시)", "b hot") +
      rect(360, 44, 280, 204, "panel", 8) +
      text(500, 66, "결제 모듈(예시)", "b hot");
  const dy = d < 0 ? -1 : lerp(SY[0] + 18, SY[2] + 18, d);
  NAMES.forEach((n, i) => {
    const on = d >= 0 && dy >= SY[i] + 18 - 1 ? "cmp" : "box";
    g +=
      rect(a0, SY[i], a1 - a0, 36, on, 6) +
      text((a0 + a1) / 2 + 10, SY[i] + 23, n, "b sm");
    if (b1 - b0 > 2) g += rect(b0, SY[i], b1 - b0, 36, on, 6);
    if (b1 - b0 > 110) g += text((b0 + b1) / 2 + 10, SY[i] + 23, n, "b sm");
  });
  if (d >= 0) g += circle(76, dy, 6, "act") + circle(396, dy, 6, "act");
  return g;
};
const modules = [...tween(8, f => split(f)), ...tween(6, d => split(1, d))];

export const viz: NetViz = {
  title: "계층형은 의존이 아래로 계속 이어진다",
  label:
    "계층형에서 요청이 프레젠테이션, 도메인, 데이터 접근 순으로 내려가고, 이행적 의존으로 UI 가 데이터 접근 기술에 묶이며, 매퍼를 두는 변형과 도메인 중심 모듈 분할로 푸는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      sc(
        flow,
        "요청이 프레젠테이션에서 도메인을 거쳐 데이터 접근까지 내려갑니다."
      ),
      sc(
        transitive,
        "이행적 의존으로 프레젠테이션도 데이터 접근에 간접적으로 묶입니다."
      ),
      sc(
        swap,
        "Palermo 가 보기에 이 결합은 데이터 접근 기술 교체의 영향을 위 계층까지 올립니다."
      ),
      sc(
        mapper,
        "매퍼가 도메인과 데이터 소스를 이어 주므로 도메인은 데이터 소스에 의존하지 않습니다."
      ),
      sc(
        modules,
        "3계층을 한 덩어리로 두지 않고 도메인별 모듈로 나눈 뒤 각 모듈 안에서 계층화합니다."
      ),
    ];
  },
};
