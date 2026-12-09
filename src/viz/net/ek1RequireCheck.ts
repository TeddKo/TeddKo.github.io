import { rect, text, type NetViz, type Scene } from "./svg.ts";

export type Guard = {
  fn: string;
  target: string;
  ex: string;
  alwaysOn: boolean;
};

export const GUARDS: Guard[] = [
  {
    fn: "require",
    target: "인자",
    ex: "IllegalArgumentException",
    alwaysOn: true,
  },
  { fn: "check", target: "상태", ex: "IllegalStateException", alwaysOn: true },
  {
    fn: "assert",
    target: "테스트용 가정",
    ex: "AssertionError",
    alwaysOn: false,
  },
];

/** assert 는 JVM -ea 가 켜져 있을 때만 실패한다. */
export const fails = (g: Guard, ea: boolean) => g.alwaysOn || ea;

const RY = (i: number) => 44 + i * 58;

function table(step: number, ea: boolean): string {
  let g = text(20, 26, "조건이 거짓일 때", "h", "start");
  GUARDS.forEach((gd, i) => {
    const y = RY(i);
    const bad = step >= 2 && fails(gd, ea);
    const skip = step >= 2 && !fails(gd, ea);
    g +=
      rect(20, y, 130, 48, "box", 6) +
      text(85, y + 29, gd.fn + "(조건)", "mono sm b");
    g += rect(166, y, 110, 48, "panel", 6) + text(221, y + 29, gd.target, "b");
    if (step >= 1)
      g +=
        rect(292, y, 230, 48, bad ? "act" : skip ? "off" : "cmp", 6) +
        text(407, y + 29, gd.ex, bad ? "mono sm inv" : "mono sm");
    if (step >= 2)
      g += text(602, y + 29, bad ? "실패" : "건너뜀", bad ? "b hot" : "b mut");
  });
  if (step >= 2)
    g += text(
      20,
      236,
      ea ? "JVM -ea 켬" : "JVM -ea 없음 (기본)",
      "h " + (ea ? "hot" : "mut"),
      "start"
    );
  return g;
}

function cast(): string {
  let g = text(20, 26, "통과한 뒤 코드", "h", "start");
  g += rect(20, 56, 170, 56, "box", 6) + text(105, 80, "x: String?", "mono b");
  g += text(105, 100, "null 일 수 있음", "sm mut");
  g += rect(230, 56, 220, 56, "cmp", 6);
  g += text(340, 80, "requireNotNull(x)", "mono sm b hot");
  g += text(340, 100, "checkNotNull 도 같음", "sm mut");
  g +=
    rect(490, 56, 170, 56, "cmp", 6) + text(575, 80, "x: String", "mono b hot");
  g += text(575, 100, "스마트 캐스트", "sm b hot");
  g += text(210, 84, "→", "h");
  g += text(470, 84, "→", "h");
  g += rect(20, 150, 640, 70, "panel", 6);
  g += text(340, 180, "x.length  // ?. 없이 호출", "mono b");
  g += text(
    340,
    202,
    "실패하면 위 예외로 중단되어 여기까지 오지 않습니다",
    "sm mut"
  );
  return g;
}

export const viz: NetViz = {
  title: "require, check, assert 는 어떤 예외로 실패하나",
  label:
    "require 는 IllegalArgumentException, check 는 IllegalStateException, assert 는 JVM -ea 일 때만 AssertionError 로 실패하고 통과하면 스마트 캐스트가 되는 애니메이션",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg: table(0, false),
        caption: "기대를 코드로 적는 세 함수입니다. 검사 대상이 다릅니다.",
      },
      {
        svg: table(1, false),
        caption:
          "조건이 거짓이면 require 는 IllegalArgumentException, check 는 IllegalStateException 입니다.",
      },
      {
        svg: table(2, false),
        caption:
          "assert 는 JVM -ea 옵션이 없으면 검사를 건너뜁니다. 운영 검증에는 못 씁니다.",
      },
      {
        svg: table(2, true),
        caption: "-ea 를 켜야 assert 도 AssertionError 를 던집니다.",
      },
      {
        svg: cast(),
        caption:
          "require/check 를 통과한 조건은 이후 참으로 간주되어 널 가능 타입이 스마트 캐스트됩니다.",
      },
    ];
  },
};
