import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export type Declared = "platform" | "nullable";

export const STAGES = ["Java 반환", "코틀린 변수", "컬렉션에 저장", "사용"];

/** 널 검사가 처음 걸리는 단계. 플랫폼 타입은 저장 단계까지 검사 없이 퍼져 사용 지점에서 실행 중에 터지고, String? 는 같은 지점에서 컴파일 오류가 난다. */
export const firstFailure = (d: Declared) =>
  d === "platform"
    ? { stage: 3, kind: "runtime" as const }
    : { stage: 3, kind: "compile" as const };

const NW = 135;
const NH = 62;
const nx = (i: number) => 25 + i * 165;

function lane(y: number, d: Declared, shown: number, title: string): string {
  const fail = firstFailure(d);
  const type = d === "platform" ? "String!" : "String?";
  const lines: string[][] = [
    ["getTitle()", "null 반환"],
    ["val title", type],
    [
      "list.add(title)",
      d === "platform" ? "검사 없이 저장" : "String? 로 보관",
    ],
    ["title.length", d === "platform" ? "NPE" : "컴파일 오류"],
  ];
  let g = text(25, y - 8, title, "h", "start");
  for (let i = 0; i < Math.min(shown, 4); i++) {
    const failed = i === fail.stage;
    const off = i > fail.stage;
    g += rect(nx(i), y, NW, NH, failed ? "act" : off ? "off" : "cmp", 6);
    const hd = failed ? "b inv" : "b";
    g += text(nx(i) + NW / 2, y + 22, STAGES[i], hd);
    g += text(
      nx(i) + NW / 2,
      y + 40,
      lines[i][0],
      failed ? "mono sm inv" : "mono sm"
    );
    g += text(
      nx(i) + NW / 2,
      y + 55,
      lines[i][1],
      failed ? "sm b inv" : "sm b hot"
    );
    if (i > 0 && i <= fail.stage)
      g += arrow(
        nx(i - 1) + NW + 2,
        y + NH / 2,
        nx(i) - 3,
        y + NH / 2,
        "wire hot"
      );
  }
  return g;
}

export const viz: NetViz = {
  title: "플랫폼 타입의 null 이 어디서 터지나",
  label:
    "Java 에서 넘어온 플랫폼 타입 String! 의 null 이 컬렉션 저장 같은 검사 없는 경로로 퍼지다 사용 지점에서 NPE 가 나고, String? 로 명시하면 사용 지점에서 컴파일 오류가 나는 애니메이션",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const a = (n: number) =>
      lane(40, "platform", n, "타입을 안 적으면 (String!)");
    return [
      {
        svg: a(1),
        caption:
          "Java 메서드는 null 을 돌려줄 수 있습니다. @Nullable 표시가 없으면 코틀린은 알 수 없습니다.",
      },
      {
        svg: a(2),
        caption:
          "타입을 적지 않으면 플랫폼 타입 String! 이 되어 컴파일러가 널 검사를 요구하지 않습니다.",
      },
      {
        svg: a(3),
        caption:
          "null 은 컬렉션 저장이나 Java 메서드 전달처럼 검사 없는 경로로 그대로 퍼집니다.",
      },
      {
        svg: a(4),
        caption: "선언에서 멀리 떨어진 사용 지점에서야 실행 중 NPE 가 납니다.",
      },
      {
        svg: a(4) + lane(160, "nullable", 4, "받는 즉시 명시하면 (String?)"),
        caption:
          "String? 로 명시하면 같은 사용 지점에서 컴파일 오류가 납니다. 오류는 null 값이 아니라 String? 타입에 대한 것이라 실행 전에 걸립니다.",
      },
    ];
  },
};
