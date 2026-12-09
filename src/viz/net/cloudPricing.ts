import {
  arrow,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { dot, head, mix, mk, nb, type P } from "./cloudKit.ts";

/** GCP sustained use discount 가 적용되는 머신 시리즈. E2 는 목록에 없다. */
export const SUD_SERIES = ["N1", "N2", "N2D", "C2", "M1", "M2"];
export const sudApplies = (series: string) => SUD_SERIES.includes(series);

const meter = (x: number, fill: number, cls: string, h = 130, y = 50) =>
  rect(x, y, 70, h, "panel", 4) +
  (fill > 0 ? rect(x, y + h - fill, 70, fill, cls, 4) : "");

const onDemand = (t: number) => {
  const src: P = [90, 120];
  const dst: P = [535, 115];
  return (
    head("온디맨드") +
    [0, 1, 2]
      .map(i => arrow(160, 100 + i * 20, 495, 100 + i * 20, "wire faint"))
      .join("") +
    [0, 1, 2]
      .map(i =>
        dot(
          mix([170, 100 + i * 20], [490, 100 + i * 20], (t * 3 + i * 0.5) % 1)
        )
      )
      .join("") +
    nb(src[0], src[1], 100, 50, "사용 시간") +
    meter(500, 130 * t, "act") +
    text(535, 40, "청구", "b") +
    text(dst[0], 204, "약정 없음", "sm mut")
  );
};

const commit = (t: number) => {
  const xs = [140, 340, 540];
  const hs = [130, 100, 66];
  const names = ["온디맨드", "savings plan", "reservation"];
  const subs = ["약정 없음", "시간당 금액 약정", "리소스·크기·리전 고정"];
  return (
    head("Azure 약정 할인 (예시)") +
    text(340, 42, "막대 높이는 예시", "sm mut") +
    xs.map((x, i) => meter(x - 35, hs[i] * t, i ? "bluebox" : "act")).join("") +
    xs.map((x, i) => text(x, 198, names[i], "b")).join("") +
    xs.map((x, i) => text(x, 216, subs[i], "sm mut")).join("")
  );
};

const CHIPS = [...SUD_SERIES, "E2"];
const sud = (k: number) => {
  const bx = 53 + k * 84 + 35;
  return (
    head("GCP 사용 시간 자동 할인") +
    CHIPS.map((c, i) => {
      const seen = i <= k;
      const ok = sudApplies(c);
      return (
        rect(53 + i * 84, 70, 70, 40, seen ? (ok ? "cmp" : "off") : "box", 6) +
        text(
          88 + i * 84,
          95,
          c,
          "mono b" + (seen && ok ? " hot" : seen ? " mut" : "")
        )
      );
    }).join("") +
    line(bx, 56, bx, 124, "wire hot") +
    (k === CHIPS.length - 1
      ? text(53 + 3 * 84 + 35, 152, "할인 적용", "b hot") +
        text(53 + 6 * 84 + 35, 152, "제외", "b")
      : "")
  );
};

const spot = (t: number, evict: number) => {
  const xs = [140, 340, 540];
  return (
    head("스팟 인스턴스") +
    xs
      .map((x, i) => {
        const gone = i === 1 && evict >= 1;
        const f = i === 1 ? Math.min(t, 0.5) : t;
        return (
          nb(
            x,
            90,
            130,
            40,
            "스팟 " + (i + 1),
            gone ? "off" : "box",
            gone ? "b mut" : "b"
          ) +
          rect(x - 55, 130, 110, 12, "panel", 3) +
          rect(x - 55, 130, 110 * f, 12, gone ? "off" : "bluebox", 3)
        );
      })
      .join("") +
    text(340, 170, "작업 진행", "sm mut") +
    (evict > 0 && evict < 1 ? dot([340, lerpY(evict)], "act", 8) : "") +
    (evict >= 1 ? text(340, 40, "회수", "b hot") : "")
  );
};
const lerpY = (t: number) => 20 + 55 * t;

const egress = (t: number) => {
  const src: P = [100, 120];
  const T: P[] = [
    [420, 50],
    [420, 120],
    [420, 190],
  ];
  const names = ["인터넷", "다른 리전", "다른 클라우드"];
  return (
    head("나가는 트래픽 (egress)") +
    T.map(p => arrow(165, 120, p[0] - 70, p[1], "wire faint")).join("") +
    T.flatMap((p, i) =>
      [0, 1].map(j =>
        dot(mix([170, 120], [p[0] - 75, p[1]], (t * 2 + j * 0.5) % 1))
      )
    ).join("") +
    nb(src[0], src[1], 130, 60, "내 서비스") +
    T.map((p, i) => nb(p[0], p[1], 140, 36, names[i])).join("") +
    text(600, 36, "요금", "b hot") +
    rect(570, 50, 60, 150, "panel", 4) +
    rect(570, 200 - 150 * t, 60, 150 * t, "act", 4)
  );
};

export const viz: NetViz = {
  title: "클라우드 요금 모델과 나가는 트래픽",
  label:
    "온디맨드, 약정 할인, GCP 사용 시간 자동 할인, 스팟 인스턴스 요금 모델과 egress 트래픽 요금의 구조",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      mk(
        "쓴 만큼 청구되고, 약정이 없어 가장 비싸고 가장 자유롭습니다.",
        tween(6, onDemand),
        150
      ),
      mk(
        "약정을 걸면 청구가 줄고, Azure 는 reservation 의 할인폭이 더 큽니다.",
        tween(5, commit),
        150
      ),
      mk(
        "N1, N2, N2D, C2, M1, M2 는 자동 할인되고 E2 는 목록에 없습니다.",
        CHIPS.map((_, k) => sud(k)),
        150
      ),
      mk(
        "스팟은 싼 대신 작업 도중에 회수될 수 있습니다.",
        [
          ...tween(3, t => spot(t * 0.5, 0)),
          ...tween(2, t => spot(0.5, t * 0.99)),
          spot(1, 1),
        ],
        150
      ),
      mk(
        "서비스 밖으로 나가는 트래픽마다 요금이 쌓입니다.",
        tween(6, egress),
        150
      ),
    ];
  },
};
