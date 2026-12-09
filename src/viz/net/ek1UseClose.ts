import { rect, text, type NetViz, type Scene } from "./svg.ts";

export type Row = { code: string; closesOnThrow: boolean };

/** 예외 없이 끝나면 세 방식 모두 닫는다. 예외가 나면 finally 나 use 만 닫는다. */
export const ROWS: Row[] = [
  { code: "use { }", closesOnThrow: true },
  { code: "try { } finally { }", closesOnThrow: true },
  { code: "block(); r.close()", closesOnThrow: false },
];

export const closed = (r: Row, thrown: boolean) => !thrown || r.closesOnThrow;

const CX = [190, 430];
const RY = (i: number) => 52 + i * 70;

function cell(x: number, y: number, thrown: boolean, ok: boolean): string {
  let g = rect(x - 6, y - 4, 232, 54, "panel", 6);
  g += rect(x, y, 62, 28, "box", 5) + text(x + 31, y + 19, "열기", "sm b");
  g +=
    rect(x + 74, y, 62, 28, thrown ? "act" : "box", 5) +
    text(
      x + 105,
      y + 19,
      thrown ? "예외" : "블록",
      thrown ? "sm b inv" : "sm b"
    );
  g +=
    rect(x + 148, y, 62, 28, ok ? "cmp" : "off", 5) +
    text(x + 179, y + 19, ok ? "닫기" : "건너뜀", ok ? "sm b hot" : "sm mut");
  g += text(
    x + 105,
    y + 46,
    ok ? "닫힘" : "자원 누수",
    ok ? "sm mut" : "sm b hot"
  );
  return g;
}

function grid(shown: number): string {
  let g = text(CX[0] + 105, 30, "정상 종료", "h");
  g += text(CX[1] + 105, 30, "예외 발생", "h");
  for (let i = 0; i < ROWS.length; i++) {
    const y = RY(i);
    g += text(16, y + 22, ROWS[i].code, "mono sm b", "start");
    if (i < shown)
      CX.forEach(
        (x, c) => (g += cell(x, y, c === 1, closed(ROWS[i], c === 1)))
      );
  }
  return g;
}

export const viz: NetViz = {
  title: "use 는 정상과 예외 모두에서 닫는다",
  label:
    "use 와 try/finally 는 블록이 정상 종료되든 예외가 나든 자원을 닫고, finally 없이 close 만 호출하면 예외 때 누수가 나는 비교 애니메이션",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: grid(0),
        caption:
          "자원을 연 뒤 블록이 정상 종료될 때와 예외가 날 때를 나눕니다.",
      },
      {
        svg: grid(1),
        caption:
          "use 는 블록이 끝나든 예외가 나든 닫아 준 뒤 예외를 그대로 넘깁니다.",
      },
      {
        svg: grid(2),
        caption:
          "try/finally 로 직접 쓰면 같은 결과지만 코드가 길어 실수하기 쉽습니다.",
      },
      {
        svg: grid(3),
        caption:
          "finally 없이 close 만 호출하면 예외 때 닫기를 건너뛰어 누수가 납니다.",
      },
    ];
  },
};
