import { lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { bounce, chip, clamp01, scene } from "./dddKit.ts";

export const SUM = 100 + 200;

export const GUARDS = [
  {
    call: 'Money(-1, "KRW")',
    chip: "-1 KRW",
    result: "음수 거부",
    site: "init",
  },
  {
    call: 'Money(100, "KR")',
    chip: "100 KR",
    result: "통화 3자 아님",
    site: "init",
  },
  {
    call: 'Money(100, "KRW") + Money(5, "USD")',
    chip: "KRW + USD",
    result: "통화 불일치",
    site: "plus",
  },
  {
    call: 'Money(100, "KRW") + Money(200, "KRW")',
    chip: "100 + 200",
    result: `Money(${SUM}, "KRW")`,
    site: "plus",
  },
] as const;

/** 생성자 규칙과 같다: 금액 0 이상, 통화 세 글자. */
export const valid = (amount: number, currency: string) =>
  amount >= 0 && currency.length === 3;

const gate = (name: string) =>
  text(340, 36, name, "h") + rect(300, 52, 80, 150, "cmp", 10);

export const viz: NetViz = {
  title: "엔티티는 id 로, 값 객체는 값으로 같다",
  label:
    "엔티티와 값 객체의 동일성 차이, String ID 와 value class ID 의 컴파일 타임 구분, Money 생성자 검증",
  W: 680,
  H: 244,
  scenes(): Scene[] {
    return [
      scene(
        8,
        "항목이 늘어도 id 가 같으면 같은 주문입니다.",
        f =>
          text(340, 30, "엔티티 Order", "h") +
          rect(200, 46, 280, 140, "box", 8) +
          chip(340, 78, "id 1001", "act", 96) +
          chip(300, 126, "항목", "cmp", 60) +
          (f > 0.15
            ? chip(lerp(40, 380, clamp01(f / 0.6)), 126, "항목", "cmp", 60)
            : "") +
          text(340, 170, "항목 " + (f < 0.6 ? 1 : 2) + "개", "sm") +
          text(340, 218, "(값은 예시입니다)", "sm mut")
      ),
      scene(
        8,
        "값이 같으면 같은 Money 입니다.",
        f =>
          text(340, 30, "값 객체 Money", "h") +
          chip(lerp(150, 290, f), 120, "1000 KRW", "box", 100) +
          chip(lerp(530, 390, f), 120, "1000 KRW", "box", 100) +
          (f >= 0.75 ? text(340, 84, "==", "h hot") : "") +
          text(340, 218, "(값은 예시입니다)", "sm mut")
      ),
      scene(
        12,
        "String ID 는 바꿔 넘겨도 컴파일되고 value class 는 막힙니다.",
        f => {
          const stay = f < 0.6 ? clamp01(f / 0.6) : 1;
          const rej = f < 0.6 ? (0.85 * f) / 0.6 : 0.85 * (1 - (f - 0.6) / 0.4);
          const side = (cx: number, typed: boolean) => {
            const k = typed ? rej : stay;
            const slotCls = (typed ? f >= 0.4 && f < 0.8 : f >= 0.6)
              ? "cmp"
              : "panel";
            return (
              text(cx, 28, typed ? "value class" : "String", "h") +
              [-60, 60]
                .map(
                  (d, j) =>
                    text(
                      cx + d,
                      66,
                      ["orderId", "customerId"][j],
                      "mono sm mut"
                    ) + rect(cx + d - 45, 74, 90, 28, slotCls, 6)
                )
                .join("") +
              chip(
                lerp(cx - 60, cx + 60, k),
                lerp(170, 88, k),
                "주문 ID",
                typed ? "bluebox" : "box",
                64
              ) +
              chip(
                lerp(cx + 60, cx - 60, k),
                lerp(170, 88, k),
                "고객 ID",
                typed ? "act" : "box",
                64
              ) +
              (typed
                ? f >= 0.6
                  ? text(cx, 214, "컴파일 오류", "b sm hot")
                  : ""
                : f >= 0.6
                  ? text(cx, 214, "컴파일됨", "b sm hot")
                  : "")
            );
          };
          return (
            side(170, false) +
            side(510, true) +
            text(340, 238, "ship(orderId, customerId) 호출 예시", "mono sm mut")
          );
        }
      ),
      scene(12, "Money 생성자가 잘못된 값을 거부합니다.", f => {
        const out = GUARDS.slice(0, 2).map((g, i) => {
          const w = f * 2 - i;
          const k = clamp01(w);
          const x = w > 0 && w < 1 ? bounce(60, 262, w) : 60;
          return (
            chip(x, 110 + i * 50, g.chip, "box", 76) +
            (k >= 0.5 ? text(520, 115 + i * 50, g.result, "sm b hot") : "")
          );
        });
        return gate("Money 생성자") + out.join("");
      }),
      scene(14, "plus 는 통화가 다르면 거부하고 같으면 합칩니다.", f => {
        const a = clamp01(f / 0.4);
        const m = clamp01((f - 0.4) / 0.3);
        const o = clamp01((f - 0.7) / 0.3);
        const bad = GUARDS[2];
        return (
          gate("Money.plus") +
          chip(
            a > 0 && a < 1 ? bounce(60, 262, a) : 60,
            90,
            bad.chip,
            "box",
            76
          ) +
          (a >= 0.5 ? text(520, 95, bad.result, "sm b hot") : "") +
          (f < 0.7
            ? chip(lerp(60, 340, m), lerp(140, 165, m), "100 KRW", "box", 76) +
              chip(lerp(60, 340, m), lerp(190, 165, m), "200 KRW", "box", 76)
            : chip(lerp(340, 540, o), 165, "300 KRW", "bluebox", 76) +
              (o >= 0.9
                ? text(540, 198, GUARDS[3].result, "sm mono b blue")
                : ""))
        );
      }),
    ];
  },
};
