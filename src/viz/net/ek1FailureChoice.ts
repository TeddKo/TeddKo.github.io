import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type Path = "none" | "throw" | "null" | "failure";

const hit = (p: Path, ...on: Path[]) => on.includes(p);

function tree(p: Path, example: boolean): string {
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    on: boolean,
    title: string,
    sub = ""
  ) =>
    rect(x, y, w, h, on ? "cmp" : "box", 6) +
    text(x + w / 2, y + (sub ? 22 : h / 2 + 4), title, on ? "b hot" : "b") +
    (sub ? text(x + w / 2, y + 40, sub, "sm mut") : "");
  const a = (x1: number, y1: number, x2: number, y2: number, on: boolean) =>
    arrow(x1, y1, x2, y2, on ? "wire hot" : "wire dash");
  const lab = (x: number, y: number, s: string, on: boolean) =>
    text(x, y, s, on ? "sm b hot" : "sm mut");
  const onThrow = hit(p, "throw");
  const onNull = hit(p, "null");
  const onFail = hit(p, "failure");
  const onQ2 = hit(p, "null", "failure");
  let g = box(230, 8, 220, 32, p !== "none", "결과를 못 만드는 상황");
  g += a(340, 40, 340, 66, p !== "none");
  g += box(230, 66, 220, 32, p !== "none", "예측할 수 있는 실패인가?");
  g += a(450, 82, 500, 82, onThrow) + lab(475, 74, "아니오", onThrow);
  g += box(
    500,
    52,
    170,
    60,
    onThrow,
    "예외 throw",
    "unchecked: 처리 누락 가능"
  );
  g += a(340, 98, 340, 134, onQ2) + lab(358, 120, "예", onQ2);
  g += box(230, 134, 220, 32, onQ2, "실패 이유를 알려야 하나?");
  g += a(300, 166, 190, 206, onNull) + lab(222, 184, "아니오", onNull);
  g += box(40, 206, 200, 56, onNull, "null", "toIntOrNull, firstOrNull");
  g += a(380, 166, 490, 206, onFail) + lab(458, 184, "예", onFail);
  g += box(
    390,
    206,
    240,
    56,
    onFail,
    "sealed 클래스 Failure",
    "Outcome.Failure(reason)"
  );
  if (example) {
    g += text(
      510,
      290,
      'parseAge("abc") → Failure("숫자가 아닙니다: abc")',
      "mono sm hot"
    );
    g += text(510, 308, 'parseAge("30") → Success(30)', "mono sm mut");
  }
  return g;
}

export const viz: NetViz = {
  title: "결과가 없을 때 null, Failure, 예외 중 무엇을 고르나",
  label:
    "결과를 못 만드는 상황에서 예측 가능성과 실패 이유 필요 여부에 따라 예외, null, sealed Failure 중 하나를 고르는 흐름도",
  W: 680,
  H: 320,
  scenes(): Scene[] {
    return [
      {
        svg: tree("none", false),
        caption:
          "서버 실패, 원소 없음, 파싱 불가처럼 결과를 못 만들 때 null, sealed Failure, 예외 중 하나를 고릅니다.",
      },
      {
        svg: tree("throw", false),
        caption:
          "예측하기 어려운 정말 예외적인 오류는 예외입니다. Kotlin 예외는 모두 unchecked 라 호출자가 빠뜨릴 수 있습니다.",
      },
      {
        svg: tree("null", false),
        caption:
          "어느 정도 예측되는 실패에서 이유가 필요 없으면 null 입니다. ~OrNull 함수가 이 방식입니다.",
      },
      {
        svg: tree("failure", false),
        caption:
          "이유를 호출자에게 알려야 하면 sealed 클래스의 Failure 입니다.",
      },
      {
        svg: tree("failure", true),
        caption:
          "parseAge 는 숫자가 아니거나 범위를 벗어나면 이유를 담은 Failure 를, 정상이면 Success 를 돌려줍니다.",
      },
    ];
  },
};
