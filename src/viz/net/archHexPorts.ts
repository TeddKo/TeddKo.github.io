import {
  arrow,
  circle,
  line,
  moveAlong,
  path,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const LEFT = ["REST 컨트롤러", "배치", "테스트 코드"];
const RIGHT = ["JPA 저장소", "메시지 발행기", "외부 결제 API"];
const Y = [70, 125, 180];
const YC = Y.map(y => y + 13);
const HEX = "M260 36 L420 36 L500 130 L420 224 L260 224 L180 130 Z";
const PORT_Y = [108, 130, 152];
const CORE_Y = [100, 130, 160];
const PL = 167;
const PR = 487;
const PW = 26;
const AX = [8, 568];
const AW = 104;

const sc = (steps: string[], caption: string, stepMs = 120): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

type Pt = [number, number];
type St = {
  left?: number[];
  right?: number[];
  core?: boolean;
  swap?: { oldW: number; newW: number };
  dots?: Pt[];
};

const inPort = (x: number, px: number) => x >= px - 3 && x <= px + PW + 3;

function draw(s: St): string {
  const dots = s.dots ?? [];
  let g = text(16, 24, "헥사고날: 포트와 어댑터", "h", "start");
  g +=
    text(AX[0] + AW / 2, 52, "주도 어댑터", "sm mut") +
    text(AX[1] + AW / 2, 52, "피주도 어댑터", "sm mut");
  g += path(HEX, "panel") + rect(270, 80, 140, 100, s.core ? "cmp" : "box", 6);
  g +=
    text(340, 124, "유스케이스", "b sm") +
    text(340, 146, "도메인 모델", "b sm");
  [PL, PR].forEach(px => {
    const on = dots.some(([x]) => inPort(x, px));
    g +=
      rect(px, 92, PW, 76, "box", 6) +
      rect(px, 92, PW, 76, on ? "cmp" : "box", 6);
    g += text(px + PW / 2, 86, "포트", "b sm");
  });
  LEFT.forEach((n, i) => {
    const on = s.left?.includes(i);
    g += rect(AX[0], Y[i] - 4, AW, 34, on ? "cmp" : "box", 6);
    g += text(AX[0] + AW / 2, Y[i] + 18, n, "b sm");
    g += arrow(AX[0] + AW + 2, YC[i], PL - 2, PORT_Y[i], "wire hot");
    g += line(PL + PW, PORT_Y[i], 270, CORE_Y[i], "wire faint");
  });
  RIGHT.forEach((n, i) => {
    const on = s.right?.includes(i);
    const sw = i === 0 ? s.swap : undefined;
    const cx = AX[1] + AW / 2;
    const w = sw ? sw.oldW : AW;
    if (w > 2)
      g += rect(
        cx - w / 2,
        Y[i] - 4,
        w,
        34,
        sw ? "off" : on ? "cmp" : "box",
        6
      );
    if (w > 90) g += text(cx, Y[i] + 18, n, "b sm");
    if (sw && sw.newW > 2) {
      g += rect(cx - sw.newW / 2, Y[i] - 4, sw.newW, 34, "cmp", 6);
      if (sw.newW > 90) g += text(cx, Y[i] + 18, "다른 DB 어댑터", "b sm");
    }
    g += line(410, CORE_Y[i], PR, PORT_Y[i], "wire faint");
    g += arrow(AX[1] - 2, YC[i], PR + PW + 2, PORT_Y[i], "wire hot");
  });
  g += text(140, 153, "호출", "sm mut") + text(540, 153, "구현", "sm mut");
  g +=
    circle(236, 248, 6, "act") +
    text(248, 252, "호출", "sm", "start") +
    arrow(310, 248, 342, 248, "wire hot") +
    text(352, 252, "의존", "sm", "start");
  dots.forEach(([x, y]) => {
    g += circle(x, y, 7, "act");
  });
  return g;
}

const inP = (i: number): Pt[] => [
  [AX[0] + AW + 2, YC[i]],
  [PL + PW / 2, PORT_Y[i]],
  [272, CORE_Y[i]],
];
const outP = (i: number): Pt[] => [
  [408, CORE_Y[i]],
  [PR + PW / 2, PORT_Y[i]],
  [AX[1] - 2, YC[i]],
];
const dots = (paths: Pt[][], n: number) =>
  paths.map(p => moveAlong(p, n, (x, y) => [x, y] as Pt));

const roundTrip = [
  ...dots([inP(0)], 8)[0].map(p => draw({ left: [0], dots: [p] })),
  ...tween(2, () => draw({ left: [0], core: true })),
  ...dots([outP(0)], 8)[0].map(p =>
    draw({ core: true, right: [0], dots: [p] })
  ),
];

const drive = (() => {
  const d = dots([inP(0), inP(1), inP(2)], 9);
  return [
    ...d[0].map((_, k) => draw({ left: [0, 1, 2], dots: d.map(a => a[k]) })),
    ...tween(2, () => draw({ left: [0, 1, 2], core: true })),
  ];
})();

const driven = (() => {
  const d = dots([outP(0), outP(1), outP(2)], 9);
  return d[0].map((_, k) =>
    draw({ core: true, right: [0, 1, 2], dots: d.map(a => a[k]) })
  );
})();

const swapDb = [
  ...tween(3, f => draw({ core: true, swap: { oldW: AW * (1 - f), newW: 0 } })),
  ...tween(3, f => draw({ core: true, swap: { oldW: 0, newW: AW * f } })),
  ...dots([outP(0)], 6)[0].map(p =>
    draw({ core: true, right: [0], swap: { oldW: 0, newW: AW }, dots: [p] })
  ),
];

export const viz: NetViz = {
  title: "헥사고날: 포트와 어댑터",
  label:
    "헥사고날 아키텍처에서 주도 어댑터가 왼쪽 포트로 애플리케이션을 호출하고 애플리케이션이 오른쪽 포트로 피주도 어댑터를 호출하며 어댑터가 포트에 의존하는 구조",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    return [
      sc(
        roundTrip,
        "요청이 왼쪽 포트로 들어가 코어를 거쳐 오른쪽 포트로 나갑니다."
      ),
      sc(
        drive,
        "컨트롤러, 배치, 테스트 코드 어느 쪽에서든 같은 코어를 구동합니다."
      ),
      sc(
        driven,
        "코어는 오른쪽 포트로 저장소, 발행기, 결제 API 를 호출합니다."
      ),
      sc(
        swapDb,
        "데이터베이스 어댑터를 다른 것으로 갈아 끼워도 코어는 그대로입니다."
      ),
    ];
  },
};
