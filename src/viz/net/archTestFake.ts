import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const QTY = 2;
export const UNIT = 500;

const sc = (steps: string[], caption: string, stepMs = 80): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

type Pt = [number, number];
type St = {
  test?: string;
  svc?: string;
  repo?: string;
  repoCls?: string;
  pay?: string;
  payCls?: string;
  dot?: Pt;
  ret?: Pt;
  cross?: boolean;
};

const x = (p: Pt) =>
  line(p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6, "wire hot") +
  line(p[0] - 6, p[1] + 6, p[0] + 6, p[1] - 6, "wire hot");

function draw(s: St): string {
  let g = text(16, 24, "PlaceOrderServiceTest", "h mono", "start");
  g +=
    rect(20, 100, 130, 60, s.svc ? "cmp" : "box", 6) +
    text(85, 128, "테스트 코드", "b") +
    text(85, 148, s.test ?? "", "sm hot");
  g +=
    rect(215, 84, 150, 92, s.svc ?? "cmp", 6) +
    text(290, 134, "PlaceOrderService", "b sm mono") +
    text(290, 152, "코어", "sm");
  g +=
    line(367, 118, 468, 80, "wire faint") +
    line(367, 146, 468, 190, "wire faint");
  g +=
    rect(470, 40, 190, 60, s.repoCls ?? "box", 6) +
    text(565, 65, "InMemoryOrderRepository", "b sm mono") +
    text(565, 86, s.repo ?? "", "sm hot");
  g +=
    rect(470, 160, 190, 60, s.payCls ?? "box", 6) +
    text(565, 185, "FakePaymentGateway", "b sm mono") +
    text(565, 206, s.pay ?? "", "sm hot");
  if (s.cross) g += x([417, 90]);
  if (s.dot) g += circle(s.dot[0], s.dot[1], 7, "act");
  if (s.ret) g += circle(s.ret[0], s.ret[1], 7, "bluebox");
  return g;
}

const TEST_IN: Pt[] = [
  [40, 108],
  [216, 108],
];
const TO_PAY: Pt[] = [
  [367, 148],
  [466, 188],
];
const BACK_PAY: Pt[] = [
  [466, 188],
  [368, 148],
];
const TO_REPO: Pt[] = [
  [367, 116],
  [466, 80],
];
const BACK_TEST: Pt[] = [
  [214, 112],
  [152, 112],
];
const f = (pts: Pt[], n: number, st: (p: Pt) => St) =>
  moveAlong(pts, n, (px, py) => st([px, py]));

const approved = [
  ...f(TEST_IN, 4, p => ({ dot: p })),
  ...f(TO_PAY, 4, p => ({ dot: p, payCls: "cmp" })),
  ...f(BACK_PAY, 4, p => ({ ret: p, payCls: "cmp", pay: "APPROVED" })),
  ...f(TO_REPO, 4, p => ({
    dot: p,
    payCls: "cmp",
    pay: "APPROVED",
    repoCls: p[0] > 460 ? "cmp" : "box",
  })),
  ...f(BACK_TEST, 3, p => ({
    ret: p,
    payCls: "cmp",
    pay: "APPROVED",
    repoCls: "cmp",
    repo: `save · total ${QTY * UNIT}`,
  })),
  {
    payCls: "cmp",
    pay: "APPROVED",
    repoCls: "cmp",
    repo: `save · total ${QTY * UNIT}`,
    test: "Placed",
  },
].map(draw);

const declined = [
  ...f(TEST_IN, 4, p => ({ dot: p })),
  ...f(TO_PAY, 4, p => ({ dot: p, payCls: "cmp" })),
  ...f(BACK_PAY, 4, p => ({ ret: p, payCls: "cmp", pay: "DECLINED" })),
  { payCls: "cmp", pay: "DECLINED", cross: true },
  {
    payCls: "cmp",
    pay: "DECLINED",
    cross: true,
    repoCls: "off",
    repo: "저장 없음",
  },
  ...f(BACK_TEST, 3, p => ({
    ret: p,
    payCls: "cmp",
    pay: "DECLINED",
    repoCls: "off",
    repo: "저장 없음",
    cross: true,
  })),
  {
    payCls: "cmp",
    pay: "DECLINED",
    repoCls: "off",
    repo: "저장 없음",
    cross: true,
    test: "Rejected",
  },
].map(draw);

const AT = [20, 140];
const AM = [235, 190];
const AD = [525, 130];
const atBox = (
  b: number[],
  w: number,
  cls: string,
  name: string,
  tcls: string
) =>
  w > 2
    ? rect(b[0] + (b[1] - w) / 2, 100, w, 56, cls, 6) +
      (w > 120 ? text(b[0] + b[1] / 2, 133, name, "b " + tcls) : "")
    : "";
const adapterDraw = (o: {
  fakeW?: number;
  realW?: number;
  px?: number;
  dot?: Pt;
}) => {
  const lit = (b: number[]) =>
    o.px !== undefined && o.px >= b[0] ? "cmp" : "box";
  let g = text(16, 24, "어댑터 통합 테스트", "h", "start");
  g += atBox(AT, AT[1], lit(AT), "통합 테스트", "sm");
  g += atBox(AM, o.fakeW ?? 0, "off", "InMemoryOrderRepository", "sm mono mut");
  g += atBox(AM, o.realW ?? 0, lit(AM), "JdbcOrderRepository", "sm mono");
  g += atBox(
    AD,
    o.realW ? (o.realW / AM[1]) * AD[1] : 0,
    lit(AD),
    "실제 DB",
    "sm"
  );
  if (o.realW === AM[1])
    g +=
      arrow(162, 128, 233, 128, "wire faint") +
      arrow(427, 128, 523, 128, "wire faint");
  return g + (o.dot ? circle(o.dot[0], o.dot[1], 7, "act") : "");
};
const adapter = [
  ...tween(2, () => adapterDraw({ fakeW: AM[1] })),
  ...tween(4, f => adapterDraw({ fakeW: AM[1] * (1 - f) })),
  ...tween(4, f => adapterDraw({ realW: AM[1] * f })),
  ...moveAlong(
    [
      [34, 128],
      [640, 128],
    ],
    12,
    (px, py) => adapterDraw({ realW: AM[1], px, dot: [px, py] })
  ),
];

const STAGES: [string, string][] = [
  ["FIT 테스트", "가짜(mock) DB"],
  ["GUI 연결", ""],
  ["통합 테스트", "테스트 DB"],
  ["운영", ""],
];
const order = moveAlong(
  [
    [34, 108],
    [535, 108],
  ],
  14,
  (px, py) => {
    let g = text(16, 24, "Cockburn 의 개발 순서", "h", "start");
    STAGES.forEach(([a, b], i) => {
      const bx = 20 + i * 165;
      g +=
        rect(bx, 96, 140, 64, px >= bx ? "cmp" : "box", 6) +
        text(bx + 70, b ? 134 : 144, a, "b") +
        (b ? text(bx + 70, 152, b, "sm") : "");
      if (i < 3) g += arrow(bx + 142, 108, bx + 163, 108, "wire faint");
    });
    return g + circle(px, py, 7, "act");
  }
);

export const viz: NetViz = {
  title: "출력 포트를 가짜로 채워 서비스를 테스트한다",
  label:
    "PlaceOrderServiceTest 가 InMemoryOrderRepository 와 FakePaymentGateway 로 PlaceOrderService 를 데이터베이스 없이 테스트하고, 어댑터는 실제 DB 로 따로 통합 테스트하는 순서와 Cockburn 의 개발 순서",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      sc(
        approved,
        `결제가 승인되면 주문이 저장되고 수량 ${QTY} x 단가 ${UNIT} 이므로 total 은 ${QTY * UNIT} 입니다.`
      ),
      sc(declined, "결제가 거절되면 저장 없이 Rejected 가 돌아옵니다."),
      sc(
        adapter,
        "어댑터는 가짜 대신 실제 DB 를 붙인 통합 테스트로 따로 검증합니다."
      ),
      sc(
        order,
        "Cockburn 이 소개한 개발 순서는 가짜 데이터베이스에서 시작해 GUI 와 테스트 데이터베이스를 지나 운영으로 갑니다."
      ),
    ];
  },
};
