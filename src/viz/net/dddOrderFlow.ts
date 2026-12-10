import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { bounce, chip, clamp01, dot, scene } from "./dddKit.ts";

export const STEPS = [
  "findById(id)",
  "order.confirm()",
  "orders.save(order)",
  "pullEvents() 발행",
] as const;

const ATTEMPTS = [
  ["상품 P", "수량 합산"],
  ["수량 0", "예외 · 수량 1 이상"],
  ["USD", "예외 · 통화 다름"],
  ["확정 후", "예외 · 수정 불가"],
] as const;

const sc = (
  n: number,
  c: string,
  d: (f: number, i: number) => string,
  ms = 100
) => scene(n, c, d, ms);

const box = (i: number, cls: string) =>
  rect(20 + i * 165, 78, 145, 44, cls, 6) +
  text(92 + i * 165, 105, STEPS[i], "mono sm") +
  (i < 3 ? arrow(167 + i * 165, 100, 183 + i * 165, 100, "wire") : "");

export const viz: NetViz = {
  title: "Order 루트를 지나가는 변경과 이벤트 발행",
  label:
    "addLine 의 규칙, confirm 의 상태 전이와 이벤트 적재, 응용 서비스의 처리 순서, 별도 트랜잭션 핸들러의 재시도와 보상, 저장과 발행의 비원자성",
  W: 680,
  H: 244,
  scenes(): Scene[] {
    return [
      sc(16, "모든 변경이 루트를 지나므로 같은 규칙이 적용됩니다.", f => {
        const cur = Math.min(3, Math.floor(f * 4));
        const w = f * 4 - cur;
        const merged = cur > 0 || w >= 0.9;
        const ok = cur === 0;
        const x = ok ? lerp(60, 330, w) : bounce(60, 205, w);
        return (
          rect(250, 56, 180, 130, "cmp", 10) +
          text(340, 78, "Order 루트", "b") +
          chip(340, 122, "상품 P ×" + (merged ? 2 : 1), "box", 100) +
          chip(
            340,
            160,
            cur === 3 ? "CONFIRMED" : "DRAFT",
            cur === 3 ? "act" : "box",
            90
          ) +
          ATTEMPTS.map((a, k) =>
            k < cur || (k === cur && w >= (k ? 0.5 : 0.9))
              ? text(
                  450,
                  82 + k * 34,
                  a[1],
                  k ? "sm b hot" : "sm b blue",
                  "start"
                )
              : ""
          ).join("") +
          (w > 0 && w < 1 ? chip(x, 122, ATTEMPTS[cur][0], "bluebox", 64) : "")
        );
      }),
      sc(
        16,
        "조회, 확정, 저장을 거친 뒤에야 이벤트가 꺼내져 발행됩니다.",
        f => {
          const x = lerp(92, 587, f);
          const idx = Math.round((x - 92) / 165);
          const confirmed = x >= 257;
          const g = clamp01((f - 0.75) / 0.25);
          return (
            STEPS.map((_, i) => box(i, i === idx ? "cmp" : "box")).join("") +
            chip(
              257,
              48,
              confirmed ? "CONFIRMED" : "DRAFT",
              confirmed ? "act" : "box",
              90
            ) +
            dot(x, 62, "act", 7) +
            (confirmed
              ? chip(lerp(257, 587, g), 165, "OrderConfirmed", "bluebox", 120) +
                text(257, 196, "_events", "mono sm mut")
              : "")
          );
        }
      ),
      sc(
        18,
        "구독자 처리가 실패하면 재시도하고 끝내 안 되면 보상하거나 사람의 개입을 요청합니다.",
        f => {
          const wa = f * 3.3;
          const xa =
            wa < 1 ? bounce(215, 375, wa) : lerp(215, 405, clamp01(wa - 1));
          const wb = f / 0.25;
          const k = Math.min(2, Math.floor(wb));
          const g = clamp01((f - 0.75) / 0.25);
          let xb = bounce(215, 375, wb - k);
          let yb = 165;
          if (f >= 0.75) {
            xb = g < 0.4 ? 375 : lerp(375, 625, (g - 0.4) / 0.6);
            yb = g < 0.4 ? lerp(165, 221, g / 0.4) : 221;
          }
          const failA = wa > 0.35 && wa < 0.65;
          const failB = f < 0.75 && wb - k > 0.35 && wb - k < 0.65;
          return (
            rect(20, 48, 170, 150, "soft", 10) +
            text(105, 68, "트랜잭션 1", "sm hot") +
            chip(105, 125, "Order 확정", "cmp", 96) +
            text(570, 62, "트랜잭션 2", "sm hot") +
            rect(410, 72, 160, 52, "cmp", 8) +
            text(490, 103, "Customer 핸들러", "b sm") +
            rect(410, 140, 160, 52, "off", 8) +
            text(490, 171, "Customer 핸들러", "b sm") +
            rect(580, 206, 90, 30, "box", 8) +
            text(625, 198, "보상 · 개입", "b sm") +
            (wa >= 1.95 ? text(625, 102, "처리됨", "b sm blue") : "") +
            (failA ? text(395, 70, "✕", "h hot") : "") +
            (failB ? text(395, 138, "✕", "h hot") : "") +
            (wa < 1.95 ? chip(xa, 98, "이벤트", "bluebox", 60) : "") +
            chip(xb, yb, "이벤트", "bluebox", 60)
          );
        }
      ),
      sc(10, "저장은 됐는데 발행이 빠질 수 있습니다.", f => {
        const x = f < 0.5 ? lerp(215, 330, f / 0.5) : 330;
        const y = f < 0.5 ? 110 : lerp(110, 215, (f - 0.5) / 0.5);
        return (
          rect(40, 80, 150, 60, "bluebox", 8) +
          text(115, 115, "save() 성공", "b sm inv") +
          rect(430, 80, 170, 60, f >= 0.6 ? "off" : "box", 8) +
          text(515, 115, "publish()", "mono sm") +
          (f >= 0.6
            ? text(515, 164, "발행 누락", "b sm hot") +
              text(515, 72, "✕", "h hot")
            : "") +
          chip(x, y, "이벤트", "bluebox", 60)
        );
      }),
    ];
  },
};
