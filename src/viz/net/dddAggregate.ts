import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { bounce, chip, clamp01, dot, scene } from "./dddKit.ts";

const sc = (n: number, c: string, d: (f: number, i: number) => string) =>
  scene(n, c, d, 110);

const root = (cls = "cmp") =>
  rect(230, 70, 140, 44, cls, 6) + text(300, 97, "Order 루트", "b");

const inside = (flash = false, qty = 1) =>
  rect(190, 30, 460, 190, flash ? "cmp" : "soft", 10) +
  text(420, 52, "Order 애그리거트", "b") +
  arrow(290, 116, 285, 148, "wire") +
  arrow(310, 116, 415, 148, "wire") +
  arrow(372, 92, 518, 92, "wire") +
  root() +
  rect(230, 150, 110, 40, "box", 6) +
  text(285, 174, "OrderLine ×" + qty, "b sm") +
  rect(360, 150, 110, 40, "box", 6) +
  text(415, 174, "OrderLine", "b sm") +
  rect(520, 70, 100, 44, "box", 6) +
  text(570, 97, "Money", "b sm");

export const viz: NetViz = {
  title: "애그리거트: 루트로만 들어가고 루트가 불변식을 지킨다",
  label:
    "Order 애그리거트의 경계와 루트, 외부의 직접 수정이 막히고 루트를 통해서만 변경되며 트랜잭션이 하나의 애그리거트에 머무는 과정",
  W: 680,
  H: 244,
  scenes(): Scene[] {
    return [
      sc(12, "외부 요청은 루트로 들어가 안쪽 항목을 갱신합니다.", f => {
        const a = clamp01(f / 0.4);
        const b = clamp01((f - 0.4) / 0.5);
        return (
          inside(false, f < 0.9 ? 1 : 2) +
          chip(80, 92, "외부 코드", "box", 84) +
          (f < 0.4
            ? dot(lerp(126, 230, a), 92)
            : dot(lerp(300, 285, b), lerp(114, 150, b)) +
              text(178, 84, "addLine()", "mono sm hot"))
        );
      }),
      sc(12, "OrderLine 을 직접 고치려는 시도는 경계에서 막힙니다.", f => {
        const x = bounce(110, 186, f);
        const y = bounce(116, 160, f);
        return (
          inside(f >= 0.45 && f < 0.8) +
          chip(80, 92, "외부 코드", "box", 84) +
          dot(x, y) +
          (f >= 0.5 ? text(90, 200, "직접 수정 ✕", "b sm hot") : "")
        );
      }),
      sc(12, "트랜잭션 범위는 Order 애그리거트 하나에 맞춥니다.", f => {
        const w = lerp(0, 300, clamp01(f / 0.7));
        return (
          text(170, 28, "트랜잭션", "sm hot") +
          rect(20, 34, Math.max(1, w), 10, "act", 3) +
          rect(20, 60, 300, 140, f >= 0.7 ? "cmp" : "soft", 10) +
          text(170, 82, "Order 애그리거트", "b") +
          chip(70, 130, "Order", "cmp", 64) +
          chip(160, 130, "OrderLine", "box", 80) +
          chip(250, 130, "Money", "box", 56) +
          rect(380, 60, 280, 140, "off", 10) +
          text(520, 82, "다른 애그리거트", "b") +
          chip(450, 130, "Customer", "box", 76) +
          chip(570, 130, "Product", "box", 76)
        );
      }),
      sc(12, "애그리거트는 하나로 묶여 읽고 저장되는 단위입니다.", f => {
        const x =
          f < 0.4
            ? lerp(20, 430, f / 0.4)
            : lerp(430, 200, clamp01((f - 0.4) / 0.4));
        return (
          (f < 0.4
            ? text(340, 40, "저장", "sm hot")
            : f < 0.8
              ? text(340, 40, "읽기", "sm hot")
              : "") +
          rect(430, 50, 230, 140, "panel", 10) +
          text(545, 74, "저장소", "b sm") +
          rect(x, 60, 230, 120, "soft", 10) +
          chip(x + 55, 130, "Order", "cmp", 60) +
          chip(x + 120, 130, "Line", "box", 52) +
          chip(x + 185, 130, "Money", "box", 56)
        );
      }),
    ];
  },
};
