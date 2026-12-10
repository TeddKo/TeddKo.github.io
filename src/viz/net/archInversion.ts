import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const sc = (steps: string[], caption: string, stepMs = 100): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

const UC = (cls = "box") =>
  rect(40, 110, 120, 56, cls, 6) + text(100, 143, "유스케이스", "b");
const IMPL = (cls = "box") =>
  rect(480, 110, 170, 56, cls, 6) + text(565, 143, "저장소 구현", "b");
const IFACE = (y: number, cls = "box") =>
  rect(250, y, 130, 56, cls, 6) +
  text(315, y + 33, "저장소 인터페이스", "b sm");
const INNER =
  rect(20, 40, 390, 190, "panel", 8) + text(36, 62, "안쪽", "sm mut", "start");
const legend =
  circle(230, 252, 6, "act") +
  text(242, 256, "호출", "sm", "start") +
  arrow(300, 252, 332, 252, "wire hot") +
  text(342, 256, "의존", "sm", "start");
const head = (s: string) => text(16, 24, s, "h", "start");
const RAIL = 122;
const DEP = 156;

const direct = moveAlong(
  [
    [170, RAIL],
    [478, RAIL],
  ],
  12,
  (x, y) =>
    head("직접 호출") +
    INNER +
    UC() +
    IMPL(x >= 478 ? "cmp" : "box") +
    arrow(162, DEP, 478, DEP, "wire hot") +
    legend +
    circle(x, y, 7, "act")
);

const iface = tween(8, f => {
  const y = lerp(48, 110, Math.min(1, f * 1.4));
  const flip = f > 0.85;
  return (
    head("인터페이스 도입") +
    INNER +
    UC() +
    IFACE(y, "cmp") +
    IMPL("off") +
    (flip
      ? arrow(162, DEP, 248, DEP, "wire hot") +
        line(382, DEP, 478, DEP, "wire faint dash")
      : arrow(162, DEP, 478, DEP, "wire hot")) +
    legend
  );
});

const bind = moveAlong(
  [
    [170, RAIL],
    [478, RAIL],
  ],
  12,
  (x, y) =>
    head("구현이 인터페이스에 맞춤") +
    INNER +
    UC() +
    IFACE(110, x >= 250 && x <= 380 ? "cmp" : "box") +
    IMPL(x >= 478 ? "cmp" : "box") +
    arrow(162, DEP, 248, DEP, "wire hot") +
    arrow(478, DEP, 382, DEP, "wire hot") +
    legend +
    circle(x, y, 7, "act")
);

const LANES = [
  ["DTO", true],
  ["함수 인자", true],
  ["해시맵", true],
  ["엔티티", false],
  ["DB 행", false],
] as const;
const crossX = (y: number) =>
  line(334, y - 6, 346, y + 6, "wire hot") +
  line(334, y + 6, 346, y - 6, "wire hot");
const boundary = tween(20, t => {
  let g =
    head("경계를 넘는 데이터") +
    line(340, 44, 340, 262, "wire dash") +
    text(180, 60, "안쪽", "sm mut") +
    text(500, 60, "바깥", "sm mut");
  const tri = t < 0.4 ? t / 0.4 : t < 0.6 ? 1 : (1 - t) / 0.4;
  LANES.forEach(([n, pass], i) => {
    const y = 78 + i * 36;
    const x = pass
      ? lerp(30, 560, t)
      : i === 4
        ? lerp(560, 350, tri)
        : lerp(30, 250, tri);
    g +=
      rect(x, y, 80, 26, pass ? "cmp" : "off", 6) +
      text(x + 40, y + 17, n, "b sm" + (pass ? "" : " mut"));
    if (!pass && tri > 0.85) g += crossX(y + 13);
  });
  return g;
});

export const viz: NetViz = {
  title: "의존성 역전: 호출은 바깥으로, 의존은 안쪽으로",
  label:
    "유스케이스가 저장소를 호출할 때 안쪽 계층이 인터페이스를 정의하고 바깥 계층이 구현해 소스 코드 의존성이 안쪽으로 남는 과정과 경계를 넘는 데이터",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      sc(
        direct,
        "유스케이스가 저장소 구현을 직접 부르면 호출과 함께 의존도 바깥을 향합니다."
      ),
      sc(
        iface,
        "안쪽에 저장소 인터페이스를 두면 유스케이스는 구현이 아니라 인터페이스에 의존합니다."
      ),
      sc(
        bind,
        "호출은 구현까지 나가지만 의존은 구현에서 인터페이스로 안쪽을 향합니다."
      ),
      sc(
        boundary,
        "경계는 DTO·함수 인자·해시맵만 넘고, 엔티티나 DB 행은 그대로 넘기지 않습니다.",
        120
      ),
    ];
  },
};
