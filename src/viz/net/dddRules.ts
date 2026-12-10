import {
  arrow,
  circle,
  lerp,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01, dot, scene } from "./dddKit.ts";

const ITEMS = 24;
const BAR = 260;

const sc = (n: number, c: string, d: (f: number, i: number) => string) =>
  scene(n, c, d, 110);

const cell = (x: number, y: number, on: boolean) =>
  rect(x, y, 18, 18, on ? "act" : "box", 3);

const bar = (x: number, y: number, share: number) =>
  rect(x, y, BAR, 16, "panel", 4) +
  (share > 0.005 ? rect(x, y, BAR * share, 16, "act", 4) : "") +
  text(x + BAR / 2, y + 32, "메모리", "sm mut");

const CLUSTER = [
  [420, 100],
  [490, 90],
  [560, 110],
  [440, 150],
  [520, 160],
  [600, 150],
];

export const viz: NetViz = {
  title: "Vernon 의 애그리거트 설계 규칙",
  label:
    "진짜 불변식으로 경계를 정하기, 애그리거트를 작게 유지하기, 다른 애그리거트를 ID 로만 참조하기, 경계 밖의 최종적 일관성",
  W: 680,
  H: 244,
  scenes(): Scene[] {
    return [
      sc(12, "진짜 불변식으로 묶은 객체는 같은 순간 함께 바뀝니다.", f => {
        const hit = clamp01(f / 0.3);
        const pulse = clamp01((f - 0.3) / 0.3);
        const a = f >= 0.3;
        const b = f >= 0.6;
        return (
          text(170, 28, "진짜 불변식", "h") +
          text(510, 28, "편해서 묶은 클러스터", "h") +
          rect(20, 46, 300, 150, "soft", 10) +
          line(120, 120, 220, 120, "wire hot") +
          text(170, 108, "불변식", "sm hot") +
          chip(90, 120, "A", a ? "act" : "cmp", 56) +
          chip(250, 120, "B", b ? "act" : "cmp", 56) +
          text(170, 190, "즉시 · 원자적", "sm mut") +
          (f < 0.3
            ? dot(lerp(30, 90, hit), lerp(60, 108, hit), "act") +
              text(
                lerp(40, 100, hit),
                lerp(54, 102, hit),
                "변경",
                "sm hot",
                "start"
              )
            : f < 0.6
              ? dot(lerp(118, 222, pulse), 120, "act")
              : "") +
          rect(380, 46, 280, 150, "off", 10) +
          CLUSTER.map((c, k) =>
            circle(c[0], c[1], 14, k === 0 && a ? "act" : "box")
          ).join("") +
          (f < 0.3 ? dot(lerp(390, 420, hit), lerp(60, 90, hit), "act") : "") +
          text(520, 190, "거짓 불변식에서 나옴", "sm mut")
        );
      }),
      sc(
        12,
        "큰 애그리거트는 항목 하나에도 전부 올라오고 작은 쪽은 루트와 최소 속성만 올라옵니다.",
        f => {
          const g = clamp01((f - 0.15) / 0.7);
          const n = Math.floor(ITEMS * g);
          const small = Math.min(2, Math.ceil(g * 2));
          return (
            text(170, 28, "큰 애그리거트", "h") +
            text(510, 28, "작은 애그리거트", "h") +
            text(170, 146, "항목 수천 개 · 그림은 일부", "sm mut") +
            rect(20, 40, 300, 84, "off", 10) +
            Array.from({ length: ITEMS }, (_, k) =>
              cell(36 + (k % 12) * 22, 54 + Math.floor(k / 12) * 22, k < n)
            ).join("") +
            bar(40, 170, n / ITEMS) +
            rect(380, 40, 280, 84, "cmp", 10) +
            [0, 1].map(k => cell(480 + k * 40, 70, k < small)).join("") +
            text(520, 112, "루트 + 최소 속성", "sm") +
            bar(400, 170, small / ITEMS) +
            (f < 0.15
              ? dot(lerp(20, 46, f / 0.15), lerp(30, 60, f / 0.15)) +
                text(60, 34, "항목 추가", "sm hot", "start")
              : "")
          );
        }
      ),
      sc(
        12,
        "객체 참조는 Customer 까지 끌려오고 ID 참조는 Order 만 올라옵니다.",
        f => {
          const g = clamp01((f - 0.3) / 0.5);
          return (
            text(170, 28, "객체 참조", "h") +
            text(510, 28, "ID 참조", "h") +
            line(102, 90, lerp(188, 158, g), lerp(90, 128, g), "wire hot") +
            chip(70, 90, "Order", f >= 0.15 ? "act" : "box", 64) +
            chip(
              lerp(230, 200, g),
              lerp(90, 128, g),
              "Customer",
              g > 0.5 ? "act" : "off",
              84
            ) +
            bar(40, 170, 0.2 + 0.5 * g) +
            chip(400, 90, "Order", f >= 0.15 ? "act" : "box", 64) +
            text(400, 118, "customerId", "mono sm") +
            arrow(436, 90, 520, 90, "wire blue") +
            chip(570, 90, "Customer", "off", 84) +
            bar(400, 170, 0.2) +
            (f < 0.15 ? dot(lerp(20, 50, f / 0.15), 60, "act") : "")
          );
        }
      ),
      sc(12, "경계 밖은 이벤트를 따라 시간차로 바뀝니다.", f => {
        const m = clamp01((f - 0.2) / 0.5);
        return (
          rect(20, 50, 200, 100, "soft", 10) +
          text(120, 70, "트랜잭션 1", "sm hot") +
          chip(120, 110, "Order", f >= 0.15 ? "act" : "cmp", 76) +
          rect(460, 50, 200, 100, "soft", 10) +
          text(560, 70, "트랜잭션 2", "sm hot") +
          chip(560, 110, "Customer", f >= 0.8 ? "act" : "cmp", 84) +
          line(222, 110, 458, 110, "wire dash") +
          (m > 0 && m < 1
            ? chip(lerp(180, 500, m), 110, "이벤트", "bluebox", 60)
            : "") +
          arrow(40, 196, 640, 196, "wire") +
          text(340, 186, "시간", "sm mut") +
          dot(lerp(40, 640, f), 196, "act")
        );
      }),
    ];
  },
};
