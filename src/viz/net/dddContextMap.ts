import {
  lerp,
  line,
  moveAlong,
  path,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01, dot, scene } from "./dddKit.ts";

export const MEANINGS = [
  ["주문", "주문한 사람"],
  ["결제", "결제 수단의 소유자"],
  ["배송", "수령인"],
] as const;

export const LINKS = [
  ["주문", "결제", "C/S"],
  ["주문", "배송", "PL"],
] as const;

const CX = [120, 340, 560];
const CLS = ["act", "bluebox", "box"];
const ATTRS = ["주문 내역", "카드", "주소"];
const ZONES = ["전력망-위치 연결", "전력망-고객 연결", "물리적 계량기"];
const START = [
  [130, 150],
  [340, 170],
  [550, 150],
];
const PILE = [
  [310, 132],
  [370, 132],
  [340, 146],
];

const PL = moveAlong<[number, number]>(
  [
    [100, 190],
    [100, 212],
    [580, 212],
    [580, 190],
  ],
  5,
  (x, y) => [x, y]
);

const ctx = (i: number) =>
  rect(CX[i] - 100, 40, 200, 160, "soft", 10) +
  text(CX[i], 62, MEANINGS[i][0] + " 컨텍스트", "h");

export const viz: NetViz = {
  title: "같은 단어도 컨텍스트마다 다른 모델이 된다",
  label:
    "큰 모델을 바운디드 컨텍스트로 나누고, 전력 회사의 미터와 주문·결제·배송의 Customer 가 컨텍스트마다 다른 뜻을 갖는 모습",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      scene(
        8,
        "한 모델에 뒤섞인 Customer 들이 서로 겹칩니다.",
        f =>
          rect(20, 40, 640, 160, "soft", 10) +
          text(340, 62, "큰 시스템의 모델", "h") +
          CLS.map((c, i) =>
            chip(
              lerp(START[i][0], PILE[i][0], f),
              lerp(START[i][1], PILE[i][1], f),
              "Customer",
              c,
              84
            )
          ).join("")
      ),
      scene(
        8,
        "컨텍스트로 갈라지면 Customer 가 각자의 영역으로 들어갑니다.",
        f =>
          CX.map((_, i) =>
            f < 0.5
              ? rect(
                  lerp(20 + (i * 640) / 3, 20 + i * 220, f),
                  40,
                  lerp(640 / 3, 200, f),
                  160,
                  "soft",
                  10
                )
              : ctx(i)
          ).join("") +
          (f < 0.5 ? text(340, 62, "큰 시스템의 모델", "h") : "") +
          CLS.map((c, i) =>
            chip(
              lerp(PILE[i][0], CX[i], f),
              lerp(PILE[i][1], 100, f),
              "Customer",
              c,
              84
            )
          ).join("")
      ),
      scene(8, "컨텍스트마다 Customer 에 붙는 속성이 다릅니다.", f => {
        const g = clamp01(f / 0.7);
        return (
          text(340, 24, "(값은 예시입니다)", "sm mut") +
          CX.map(
            (x, i) =>
              ctx(i) +
              chip(x, 100, "Customer", CLS[i], 84) +
              chip(x, lerp(236, 160, g), ATTRS[i], "cmp", 76) +
              (f >= 0.7 ? text(x, 130, MEANINGS[i][1], "sm") : "")
          ).join("")
        );
      }),
      scene(
        8,
        "같은 '미터' 가 영역마다 다른 대상으로 갈라집니다.",
        f =>
          text(20, 30, "Fowler 의 전력 회사 예", "sm mut", "start") +
          CX.map(
            (x, i) =>
              rect(x - 100, 70, 200, 130, "soft", 10) +
              text(x, 190, ZONES[i], "b sm")
          ).join("") +
          chip(340, 26, "미터", "box", 56) +
          CX.map((x, i) =>
            chip(
              lerp(340, x, f),
              lerp(26, 150, f),
              "미터",
              f < 0.7 ? "box" : CLS[i],
              56
            )
          ).join("")
      ),
      scene(
        10,
        "주문에서 결제와 배송으로 이어지는 관계가 선으로 명시됩니다.",
        (f, i) => {
          const g = clamp01(f / 0.5);
          const u = clamp01((f - 0.5) / 0.5);
          const x = [100, 340, 580];
          const pl = PL[Math.max(0, i - 5)];
          return (
            x
              .map(
                (c, i) =>
                  rect(c - 75, 50, 150, 140, "soft", 10) +
                  text(c, 72, MEANINGS[i][0], "h") +
                  chip(c, 125, "Customer", CLS[i], 84)
              )
              .join("") +
            line(175, 125, lerp(175, 265, g), 125, "wire hot") +
            (f >= 0.25 ? path("M100 190V212H580V190", "wire hot") : "") +
            (f > 0.5
              ? text(220, 113, LINKS[0][2], "sm blue") +
                text(340, 204, LINKS[1][2], "sm blue") +
                dot(lerp(175, 265, u), 125, "act") +
                dot(pl[0], pl[1], "bluebox")
              : "")
          );
        }
      ),
    ];
  },
};
