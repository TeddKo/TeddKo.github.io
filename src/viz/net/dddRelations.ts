import {
  arrow,
  circle,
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

export const EXAMPLE_LINKS = [
  ["주문", "결제", "C/S"],
  ["주문", "배송", "PL"],
] as const;

const pan = (x: number, title: string, w = 320) =>
  rect(x, 10, w, 224, "panel", 10) + text(x + w / 2, 34, title, "h");

const NODE = ["act", "bluebox", "box", "off", "cmp", "act", "bluebox"];
const PAIRS = [
  [0, 3],
  [1, 4],
  [2, 5],
  [3, 6],
  [0, 2],
  [1, 5],
  [4, 6],
  [0, 5],
  [2, 4],
  [1, 3],
];
const MUD = [
  [510, 100],
  [556, 120],
  [570, 166],
  [530, 196],
  [480, 180],
  [455, 138],
  [500, 148],
];

const PL = moveAlong<[number, number]>(
  [
    [105, 56],
    [105, 32],
    [575, 32],
    [575, 56],
  ],
  12,
  (x, y) => [x, y]
);

export const viz: NetViz = {
  title: "컨텍스트 맵의 관계 패턴",
  label:
    "컨텍스트 맵 관계 패턴 아홉 가지(Partnership 에서 Big Ball of Mud 까지)와 주문·결제·배송·외부 택배사 예시 맵",
  W: 680,
  H: 244,
  scenes(): Scene[] {
    return [
      scene(
        8,
        "두 팀의 조율은 함께 차오르고 공유 영역의 변경은 양쪽에 닿습니다.",
        f => {
          const t1 = clamp01(f / 0.4);
          const t2 = clamp01((f - 0.4) / 0.35);
          const both = f >= 0.75;
          return (
            pan(10, "Partnership") +
            pan(350, "Shared Kernel") +
            text(195, 66, "계획과 통합 조율", "sm mut") +
            [92, 152]
              .map(
                (y, k) =>
                  chip(60, y, k ? "팀 B" : "팀 A", "box", 56) +
                  rect(100, y - 10, 190, 20, "panel", 4) +
                  rect(
                    100,
                    y - 10,
                    Math.max(1, 190 * f),
                    20,
                    k ? "bluebox" : "act",
                    4
                  )
              )
              .join("") +
            rect(380, 90, 110, 90, both ? "cmp" : "box", 8) +
            rect(450, 90, 110, 90, both ? "cmp" : "box", 8) +
            rect(450, 90, 40, 90, f >= 0.4 ? "act" : "cmp", 0) +
            text(412, 140, "A", "h") +
            text(528, 140, "B", "h") +
            text(470, 200, "공유 영역", "sm mut") +
            (f < 0.4
              ? dot(470, lerp(46, 135, t1), "act") +
                text(490, lerp(50, 139, t1), "변경", "sm hot", "start")
              : both
                ? ""
                : dot(lerp(470, 412, t2), lerp(135, 162, t2), "act") +
                  dot(lerp(470, 528, t2), lerp(135, 162, t2), "act"))
          );
        }
      ),
      scene(
        8,
        "요구는 상류 모델에 반영되고 상류 모델은 그대로 내려옵니다.",
        f => {
          const g = clamp01(f / 0.5);
          const h = clamp01((f - 0.5) / 0.4);
          const k = clamp01(f / 0.6);
          return (
            pan(10, "Customer/Supplier") +
            pan(350, "Conformist") +
            chip(70, 150, "상류 U", "box", 64) +
            chip(270, 150, "하류 D", "box", 64) +
            line(104, 150, 238, 150, "wire") +
            chip(45, 96, "모델", "box", 52) +
            (f < 0.5
              ? dot(lerp(238, 102, g), 150, "act") +
                text(lerp(238, 102, g), 134, "요구", "sm hot")
              : chip(
                  lerp(70, 120, h),
                  lerp(150, 96, h),
                  "요구",
                  "bluebox",
                  52
                ) + text(170, 200, "요구 반영", "sm hot")) +
            chip(410, 150, "상류 U", "box", 64) +
            chip(610, 150, "하류 D", "box", 64) +
            chip(410, 96, "U 모델", "act", 60) +
            (f < 0.6
              ? chip(610, 96, "D 모델", "off", 60) +
                chip(lerp(410, 610, k), 96, "U 모델", "act", 60)
              : chip(610, 96, "U 모델", "act", 60) +
                text(510, 200, "그대로 따름", "sm hot"))
          );
        }
      ),
      scene(10, "상대 모델이 번역 계층을 지나며 내 모델로 바뀝니다.", f => {
        const x = lerp(580, 100, f);
        const label = x > 400 ? "외부 모델" : x > 280 ? "번역" : "내 모델";
        const cls = x > 400 ? "off" : x > 280 ? "cmp" : "act";
        return (
          pan(10, "Anticorruption Layer", 660) +
          rect(40, 100, 120, 70, "box", 8) +
          text(100, 190, "내 모델", "b sm") +
          rect(280, 90, 120, 90, "cmp", 8) +
          text(340, 200, "번역 계층", "b sm hot") +
          rect(520, 100, 120, 70, "off", 8) +
          text(580, 190, "상대 시스템", "b sm") +
          chip(x, 135, label, cls, 70)
        );
      }),
      scene(
        10,
        "클라이언트는 한 서비스로 모이고 모델은 공통 언어를 거칩니다.",
        f => {
          const ys = [90, 140, 190];
          const x = lerp(450, 555, f);
          const label = x < 490 ? "모델 1" : x < 530 ? "공통" : "모델 2";
          const cls = x < 490 || x >= 530 ? "box" : "act";
          return (
            pan(10, "Open-host Service") +
            pan(350, "Published Language") +
            ys.map(y => line(70, y, 190, 140, "wire faint")).join("") +
            rect(190, 110, 90, 60, "cmp", 8) +
            text(235, 144, "공개 서비스", "b sm") +
            ys
              .map(
                (y, k) =>
                  chip(50, y, "ABC"[k], "box", 36) +
                  (() => {
                    const p = clamp01((f - k * 0.2) / 0.5);
                    return p > 0 && p < 1
                      ? dot(lerp(70, 190, p), lerp(y, 140, p))
                      : "";
                  })()
              )
              .join("") +
            chip(400, 140, "모델 1", "box", 64) +
            chip(620, 140, "모델 2", "box", 64) +
            rect(470, 110, 80, 60, "soft", 8) +
            text(510, 100, "공통 언어", "b sm hot") +
            chip(x, 140, label, cls, 64)
          );
        }
      ),
      scene(8, "한쪽은 선이 끊겨 갈라서고 다른 쪽은 선이 엉킵니다.", f => {
        const a = lerp(110, 60, f);
        const b = lerp(230, 280, f);
        const n = Math.ceil(f * PAIRS.length);
        return (
          pan(10, "Separate Ways") +
          pan(350, "Big Ball of Mud") +
          (f < 0.4
            ? line(a + 20, 140, b - 20, 140, "wire")
            : text(170, 147, "✕", "h hot")) +
          chip(a, 140, "A", "box", 40) +
          chip(b, 140, "B", "box", 40) +
          PAIRS.slice(0, n)
            .map(p =>
              line(
                MUD[p[0]][0],
                MUD[p[0]][1],
                MUD[p[1]][0],
                MUD[p[1]][1],
                "wire"
              )
            )
            .join("") +
          MUD.map((m, k) => circle(m[0], m[1], 11, NODE[k])).join("") +
          text(170, 214, "분리", "b sm") +
          text(510, 222, "경계 불일치", "b sm")
        );
      }),
      scene(
        12,
        "예시 맵의 세 흐름이 각 관계를 따라 들어갑니다.",
        (f, i) => {
          const pl = PL[i];
          const y = lerp(206, 104, f);
          const cls = y > 174 ? "off" : y > 142 ? "cmp" : "act";
          const label = y > 174 ? "택배사" : y > 142 ? "번역" : "배송";
          return (
            text(340, 22, "Published Language", "sm hot") +
            path("M105 56V32H575V46", "wire hot") +
            arrow(575, 38, 575, 55, "wire hot") +
            rect(20, 56, 170, 76, "soft", 10) +
            text(105, 76, "주문 · 상류 U", "b sm") +
            rect(255, 56, 170, 76, "soft", 10) +
            text(340, 76, "결제 · 하류 D", "b sm") +
            rect(490, 56, 170, 76, "soft", 10) +
            text(575, 76, "배송", "b sm") +
            arrow(190, 104, 255, 104, "wire blue") +
            text(222, 92, EXAMPLE_LINKS[0][2], "sm blue") +
            rect(490, 142, 170, 32, "cmp", 6) +
            text(484, 162, "Anticorruption Layer", "sm b hot", "end") +
            rect(490, 184, 170, 44, "off", 8) +
            text(484, 211, "외부 택배사", "b sm", "end") +
            dot(lerp(190, 255, (f * 2) % 1), 104, "bluebox") +
            dot(pl[0], pl[1], "act") +
            chip(575, y, label, cls, 56)
          );
        },
        90
      ),
    ];
  },
};
