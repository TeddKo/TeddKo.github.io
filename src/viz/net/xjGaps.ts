import { rect, text, type NetViz, type Scene } from "./svg.ts";

const lines = (x: number, y: number, ls: string[], cls = "") =>
  ls.map((l, i) => text(x, y + i * 24, l, cls, "start")).join("");

const CARDS = ["주석", "스키마", "날짜 타입", "큰 정수"];

function draw(cur: number, ls: string[], mono = ""): string {
  let g = text(16, 28, "JSON 에 없는 것", "h", "start");
  CARDS.forEach((c, i) => {
    g += rect(16 + i * 164, 44, 152, 44, i === cur ? "cmp" : "box", 6);
    g += text(92 + i * 164, 72, c, i === cur ? "b hot" : "b");
  });
  g += rect(16, 104, 644, 146, "panel", 6);
  g += lines(34, 136, ls);
  if (mono) g += text(34, 136 + ls.length * 24 + 4, mono, "b hot", "start");
  return g;
}

export const viz: NetViz = {
  title: "JSON 이 빼 놓은 것: 주석, 스키마, 날짜, 큰 정수",
  label:
    "JSON 에 주석, 스키마, 날짜 타입이 없고 2^53 범위를 넘는 큰 정수는 정밀도가 보장되지 않는 네 가지 약점",
  W: 680,
  H: 268,
  scenes(): Scene[] {
    return [
      {
        svg: draw(0, [
          "RFC 8259 의 문법에는 주석이 없음",
          "MDN 도 주석과 마지막 쉼표를 모두 파싱 오류로 설명",
          "설정 파일에 JSON 을 쓰기 불편한 이유",
        ]),
        caption: "주석과 마지막 쉼표는 파싱 오류입니다.",
      },
      {
        svg: draw(1, [
          "스키마가 문법에 포함되지 않음",
          "JSON Schema 가 구조와 값 제약을 따로 기술하고",
          "검증기와 생성기 생태계가 있음",
          "다만 XSD 처럼 거의 모든 곳에서 기본으로 기대할 수준은 아님",
        ]),
        caption: "스키마 자리는 JSON Schema 가 따로 채웁니다.",
      },
      {
        svg: draw(2, [
          "날짜 타입이 없어서 문자열로 보내야 함",
          "ISO 8601 로 맞추자는 합의는 관행",
          "시간대를 빼고 보내는 순간 버그가 시작됨",
        ]),
        caption: "날짜는 문자열이고 형식은 합의에 기댑니다.",
      },
      {
        svg: draw(
          3,
          [
            "RFC 8259: IEEE 754 배정밀도를 쓰는 소프트웨어끼리는",
            "-(2^53)+1 부터 (2^53)-1 까지의 정수가 정확히 일치",
            "그 밖의 값은 바뀔 수 있음 (예: 12345678901234567890)",
          ],
          "서버가 큰 ID 를 문자열로 내려 주는 이유"
        ),
        caption:
          "Snowflake 같은 64비트 ID 를 JSON 숫자로 보내면 웹 클라이언트에서 값이 바뀌어 보입니다.",
      },
    ];
  },
};
