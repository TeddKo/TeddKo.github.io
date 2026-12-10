import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const LAYERS = [
  "Controller",
  "Service (도메인 로직)",
  "Repository (JPA)",
  "DB",
];
const LY = [40, 94, 148, 202];
const LX = 70;
const LW = 180;
const RX = 160;
const HY = 116;
const HD = 150;

const sc = (steps: string[], caption: string, stepMs = 90): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

type St = {
  lay?: string[];
  dep?: number;
  web?: string;
  per?: string;
  perW?: number;
  newW?: number;
  hot?: boolean;
  extra?: string;
  dots?: [number, number][];
};

function draw(s: St): string {
  let g = text(160, 22, "계층형", "h") + text(520, 22, "헥사고날", "h");
  LAYERS.forEach((n, i) => {
    g +=
      rect(LX, LY[i], LW, 30, s.lay?.[i] ?? "box", 6) +
      text(RX, LY[i] + 20, n, "b");
    if (i < 3)
      g += arrow(
        RX,
        LY[i] + 32,
        RX,
        LY[i + 1] - 2,
        s.dep === i ? "wire hot" : "wire ink"
      );
  });
  const pw = s.perW ?? 80;
  g +=
    rect(344, 106, 80, 52, s.web ?? "box", 6) +
    text(384, 134, "Web", "b sm") +
    text(384, 148, "어댑터", "b sm");
  g += rect(460, 90, 96, 84, "cmp", 6);
  g += text(508, 140, "코어", "b") + text(508, 158, "(포트 포함)", "sm");
  if (pw > 2) g += rect(632 - pw / 2, 106, pw, 52, s.per ?? "box", 6);
  if (pw > 70)
    g +=
      text(632, 134, "Persistence", "b sm") + text(632, 148, "어댑터", "b sm");
  if (s.newW) {
    g += rect(632 - s.newW / 2, 106, s.newW, 52, "cmp", 6);
    if (s.newW > 70)
      g += text(632, 134, "새", "b sm") + text(632, 148, "어댑터", "b sm");
  }
  const hot = s.hot ? "wire hot" : "wire ink";
  g += arrow(426, HD, 458, HD, hot) + arrow(590, HD, 558, HD, hot);
  g +=
    text(442, HD - 8, "호출", "sm mut") + text(574, HD - 8, "구현", "sm mut");
  g += s.extra ?? "";
  (s.dots ?? []).forEach(([x, y]) => {
    g += circle(x, y, 6, "act");
  });
  return g;
}

const lit = (y: number) => LY.map(v => (y >= v + 14 ? "cmp" : "box"));
const flow = moveAlong(
  [
    [RX - 40, LY[0] + 15],
    [RX - 40, LY[3] + 15],
  ],
  12,
  (x, y) => [x, y] as [number, number]
).map((p, i) => {
  const hx = lerp(364, 632, (i + 1) / 12);
  return draw({
    lay: lit(p[1]),
    web: "cmp",
    per: hx >= 592 ? "cmp" : "box",
    dots: [p, [hx, HY]],
  });
});

const layeredDep = [0, 1].flatMap(() =>
  tween(6, t =>
    draw({
      lay: ["box", "cmp", "cmp", "box"],
      dep: 1,
      hot: true,
      dots: [[RX - 40, lerp(LY[1] + 33, LY[2] - 12, t)]],
    })
  )
);
const hexDep = [0, 1].flatMap(() =>
  tween(6, t =>
    draw({
      hot: true,
      web: "cmp",
      per: "cmp",
      dots: [
        [lerp(426, 444, t), HD],
        [lerp(590, 572, t), HD],
      ],
    })
  )
);

const note = text(RX + 98, LY[2] + 20, "기술 교체", "b sm hot", "start");
const hexNote = text(508, 196, "변경 없음", "sm mut");
const swap = [
  ...tween(4, f =>
    draw({
      lay: ["box", "box", f > 0.5 ? "cmp" : "box", "box"],
      extra: note + hexNote,
      perW: 80 * (1 - f),
      per: "off",
    })
  ),
  ...moveAlong(
    [
      [RX - 40, LY[2] + 15],
      [RX - 40, LY[0] + 15],
    ],
    8,
    (x, y) => [x, y] as [number, number]
  ).map((p, i) =>
    draw({
      lay: LY.map((v, k) => (p[1] <= v + 16 && k < 3 ? "cmp" : "box")),
      extra: note + hexNote,
      perW: 0,
      newW: 80 * Math.min(1, (i + 1) / 4),
      dots: [p],
    })
  ),
];

export const viz: NetViz = {
  title: "계층형과 헥사고날의 의존성 방향",
  label:
    "계층형은 Controller 에서 Service, Repository, DB 로 위에서 아래로 의존하고, 헥사고날은 Web 어댑터와 Persistence 어댑터가 모두 코어의 포트를 향해 안쪽으로 의존하는 비교",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      sc(
        flow,
        "요청이 계층형에서는 Controller 에서 DB 로 내려가고 헥사고날에서는 코어를 거쳐 어댑터로 나갑니다."
      ),
      sc(layeredDep, "계층형은 Service 가 Repository 를 향해 의존합니다.", 110),
      sc(hexDep, "헥사고날은 두 어댑터가 코어를 향해 의존합니다.", 110),
      sc(
        swap,
        "의존 방향상 계층형은 기술 교체가 위 계층까지 번지고 헥사고날은 Persistence 어댑터만 바뀝니다."
      ),
    ];
  },
};
