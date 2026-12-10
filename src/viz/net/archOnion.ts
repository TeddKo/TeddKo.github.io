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

const R = [30, 66, 122];
const CX = 170;
const CY = 140;
const CHIP = [240, 122, 48, 36];
const IFACE: [number, number] = [CX + 28, CY - 40];

const sc = (steps: string[], caption: string, stepMs = 100): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

const polar = (deg: number, r: number): [number, number] => [
  CX + r * Math.cos((deg * Math.PI) / 180),
  CY + r * Math.sin((deg * Math.PI) / 180),
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function draw(u: number, extra = ""): string {
  let g = text(16, 24, "어니언 아키텍처", "h", "start");
  for (let i = 2; i >= 0; i--) {
    const r = lerp(i ? R[i - 1] : 0, R[i], clamp(u - i));
    if (r > 0.5) g += circle(CX, CY, r, i === 0 ? "cmp" : "box");
  }
  if (u >= 1)
    g += text(CX, CY - 2, "도메인", "b sm") + text(CX, CY + 14, "모델", "b sm");
  if (u >= 2)
    g +=
      text(CX, CY - 50, "저장소", "sm") + text(CX, CY - 38, "인터페이스", "sm");
  if (u >= 3) g += text(CX, CY - 100, "UI·인프라·테스트", "sm");
  return g + extra;
}

const grow = tween(15, t => draw(t * 3));

const ANGLES = [-40, 50, 140];
const wires = ANGLES.map(a => {
  const [x1, y1] = polar(a, 112);
  const [x2, y2] = polar(a, 38);
  return arrow(x1, y1, x2, y2, "wire hot");
}).join("");
const inward = tween(12, t =>
  draw(
    3,
    wires +
      ANGLES.map(a => {
        const [x, y] = polar(a, lerp(106, 44, t));
        return circle(x, y, 6, "act");
      }).join("")
  )
);

const impl = (cls = "cmp") =>
  rect(CHIP[0], CHIP[1], CHIP[2], CHIP[3], cls, 6) +
  text(CHIP[0] + CHIP[2] / 2, CHIP[1] + 15, "저장소", "b sm") +
  text(CHIP[0] + CHIP[2] / 2, CHIP[1] + 29, "구현", "b sm");
const START: [number, number] = [CHIP[0] - 1, CHIP[1] + 10];
const injectWire =
  arrow(START[0], START[1], IFACE[0] + 5, IFACE[1] + 3, "wire hot dash") +
  text(262, CY - 38, "주입", "sm hot");
const inject = moveAlong([START, [IFACE[0] + 4, IFACE[1] + 2]], 12, (x, y) =>
  draw(3, impl() + injectWire + circle(x, y, 7, "act"))
);

const DB = [380, 122, 150, 36];
const db = (cls: string) =>
  rect(DB[0], DB[1], DB[2], DB[3], cls, 6) +
  text(DB[0] + DB[2] / 2, DB[1] + 23, "데이터베이스", "b sm") +
  text(DB[0] + DB[2] / 2, DB[1] + 56, "외부 서비스", "sm mut");
const dbWire =
  impl() +
  injectWire +
  arrow(CHIP[0] + CHIP[2] + 2, CY, DB[0] - 2, CY, "wire ink");
const external = moveAlong(
  [
    [CHIP[0] + CHIP[2] + 4, CY],
    [DB[0] - 2, CY],
  ],
  10,
  (x, y) =>
    draw(
      3,
      dbWire + db(x >= DB[0] - 8 ? "cmp" : "box") + circle(x, y, 7, "act")
    )
);

export const viz: NetViz = {
  title: "어니언: 모든 결합이 중심을 향한다",
  label:
    "어니언 아키텍처에서 도메인 모델이 중심에 있고 저장소 인터페이스와 UI, 인프라, 테스트가 바깥에 놓이며 저장소 구현은 코어 밖의 인프라 층에서 주입되고 데이터베이스는 외부 서비스인 구조",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      sc(
        grow,
        "도메인 모델을 중심으로 저장소 인터페이스, UI·인프라·테스트 층이 차례로 감쌉니다."
      ),
      sc(inward, "모든 결합이 바깥 층에서 중심을 향합니다."),
      sc(
        inject,
        "저장소 구현은 코어 밖에 있다가 실행 시점에 인터페이스 자리로 주입됩니다."
      ),
      sc(external, "데이터베이스는 중심이 아니라 코어 밖의 외부 서비스입니다."),
    ];
  },
};
