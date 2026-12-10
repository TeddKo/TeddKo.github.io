import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, frames, play } from "./ek1Kit.ts";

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
const cx = (i: number) => nx(i) + NW / 2;
const YA = 46;
const YB = 176;

type LS = {
  shown: number;
  notes: number;
  tok: number | null;
  tokOff: boolean;
  scan: number | null;
  fail: boolean;
  shake: number;
  tag: number;
  nul: number | null;
};
const L0: LS = {
  shown: 0,
  notes: 0,
  tok: null,
  tokOff: false,
  scan: null,
  fail: false,
  shake: 0,
  tag: 0,
  nul: null,
};

function lane(d: Declared, y: number, title: string, s: LS): string {
  const fl = firstFailure(d);
  const type = d === "platform" ? "String!" : "String?";
  const lines: string[][] = [
    ["getTitle()", "null 반환"],
    ["val title", type],
    [
      "list.add(title)",
      d === "platform" ? "검사 없이 저장" : "title 그대로 저장",
    ],
    ["title.length", d === "platform" ? "NPE" : "컴파일 오류"],
  ];
  const rail = y + NH + 14;
  let g = text(25, y - 12, title, "h", "start");
  g += line(cx(0), rail, cx(3), rail, "wire faint");
  for (let i = 0; i < s.shown; i++) {
    const bad = i === fl.stage && s.fail;
    const x = nx(i) + (bad ? s.shake : 0);
    const seen = i < s.notes || bad;
    g += rect(x, y, NW, NH, bad ? "act" : seen ? "cmp" : "box", 6);
    g += text(x + NW / 2, y + 22, STAGES[i], bad ? "b inv" : "b");
    g += text(x + NW / 2, y + 40, lines[i][0], bad ? "mono sm inv" : "mono sm");
    if (seen)
      g += text(x + NW / 2, y + 55, lines[i][1], bad ? "sm b inv" : "sm b hot");
    if (i > 0)
      g += arrow(nx(i - 1) + NW + 2, y + NH / 2, nx(i) - 3, y + NH / 2, "wire");
  }
  if (s.tok !== null)
    g += chip(
      s.tok,
      rail,
      38,
      "null",
      s.tokOff ? "off" : "act",
      s.tokOff ? "sm mut" : "sm b inv"
    );
  if (s.nul !== null) g += chip(s.nul, rail, 70, "@Nullable", "off", "sm mut");
  if (s.scan !== null)
    g += chip(s.scan, rail, 62, "컴파일러", "bluebox", "sm b inv");
  if (s.tag > 0) {
    const w = 70 * s.tag;
    g += rect(cx(3) - w / 2, y - 30, w, 20, "cmp", 5);
    if (s.tag >= 1)
      g += text(
        cx(3),
        y - 16,
        d === "platform" ? "실행 중" : "실행 전",
        "sm b hot"
      );
  }
  return g;
}

const both = (a: LS, b?: LS) =>
  lane("platform", YA, "타입을 안 적으면 (String!)", a) +
  (b ? lane("nullable", YB, "받는 즉시 명시하면 (String?)", b) : "");

export const viz: NetViz = {
  title: "플랫폼 타입의 null 이 어디서 터지나",
  label:
    "Java 에서 넘어온 null 토큰을 String! 로 받으면 컬렉션 저장 같은 검사 없는 경로로 퍼지다 사용 지점에서 NPE 가 나고, String? 로 명시하면 컴파일러가 실행 전에 같은 지점에서 컴파일 오류를 내는 애니메이션",
  W: 680,
  H: 272,
  scenes(): Scene[] {
    const A_FIN: LS = { ...L0, shown: 4, notes: 3, fail: true };
    const B_FIN: LS = {
      ...L0,
      shown: 4,
      notes: 3,
      fail: true,
      tok: cx(0),
      tokOff: true,
      scan: cx(3),
    };
    return [
      play(
        frames(6, (_, k) => {
          const t = Math.min(1, (k + 1) / 4);
          return both({
            ...L0,
            shown: Math.min(4, k + 1),
            notes: 1,
            tok: cx(0),
            nul: cx(0) + 62 + (1 - t) * 90,
          });
        }),
        "null 이 나오지만 @Nullable 표시 칸이 비어 있어 코틀린은 알 수 없습니다."
      ),
      play(
        frames(8, (_, k) => {
          const x =
            k < 4
              ? cx(0) + ((cx(1) - cx(0)) * (k + 1)) / 4
              : cx(1) + ((cx(2) - cx(1)) * (k - 3)) / 4;
          return both({
            ...L0,
            shown: 4,
            notes: 1 + (k >= 3 ? 1 : 0) + (k >= 7 ? 1 : 0),
            tok: x,
          });
        }),
        "타입을 적지 않으면 String! 이 되어 null 이 검사 없이 컬렉션까지 퍼집니다."
      ),
      play(
        frames(8, (_, k) => {
          const shake = [0, 0, 0, 0, 5, -5, 3, 0][k];
          return both(
            k < 4
              ? {
                  ...L0,
                  shown: 4,
                  notes: 3,
                  tok: cx(2) + ((cx(3) - cx(2)) * (k + 1)) / 4,
                }
              : { ...A_FIN, shake }
          );
        }),
        "선언에서 먼 사용 지점에서야 실행 중 NPE 가 납니다."
      ),
      play(
        frames(7, (_, k) => {
          const p = Math.min(1, (k + 1) / 6);
          return both(A_FIN, {
            ...L0,
            shown: 4,
            notes: k >= 6 ? 3 : Math.floor(p * 3),
            tok: cx(0),
            tokOff: true,
            scan: cx(0) + (cx(3) - cx(0)) * p,
            fail: k >= 6,
          });
        }),
        "String? 로 명시하면 같은 사용 지점에서 컴파일러가 막습니다."
      ),
      play(
        frames(4, t => both({ ...A_FIN, tag: t }, { ...B_FIN, tag: t })),
        "같은 사용 지점의 오류가 실행 중에서 실행 전으로 당겨집니다."
      ),
    ];
  },
};
