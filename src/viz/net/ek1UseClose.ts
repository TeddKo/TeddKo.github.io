import {
  arrow,
  circle,
  lerp,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, frames, play } from "./ek1Kit.ts";

export type Row = { code: string; closesOnThrow: boolean };

/** 예외 없이 끝나면 세 방식 모두 닫는다. 예외가 나면 finally 나 use 만 닫는다. */
export const ROWS: Row[] = [
  { code: "use { }", closesOnThrow: true },
  { code: "try { } finally { }", closesOnThrow: true },
  { code: "block(); r.close()", closesOnThrow: false },
];

export const closed = (r: Row, thrown: boolean) => !thrown || r.closesOnThrow;

const LY = (i: number) => 80 + i * 80;
const OPEN = 240;
const BLOCK = 360;
const CLOSE = 480;
const OUT = 620;

type L = {
  r: number | null;
  closed: boolean;
  close: "idle" | "done" | "skip";
  e: number | null;
  ring: number;
  leak: boolean;
  rad?: number;
};
const L0: L = {
  r: OPEN,
  closed: false,
  close: "idle",
  e: null,
  ring: 0,
  leak: false,
};
const SHOWN: L | null = null;

function lane(i: number, s: L | null): string {
  const y = LY(i);
  let g = text(14, y + 4, ROWS[i].code, "mono sm b", "start");
  if (!s) return g;
  const nodes: [number, string, string][] = [
    [OPEN, "열기", "box"],
    [BLOCK, "블록", "box"],
    [
      CLOSE,
      "닫기",
      s.close === "done" ? "cmp" : s.close === "skip" ? "off" : "box",
    ],
  ];
  g +=
    arrow(OPEN + 32, y, BLOCK - 32, y, "wire faint") +
    arrow(BLOCK + 32, y, CLOSE - 32, y, "wire faint");
  for (const [x, n, cls] of nodes)
    g += rect(x - 30, y - 15, 60, 30, cls, 5) + text(x, y + 4, n, "sm b");
  if (s.r !== null) {
    if (s.ring) g += circle(s.r, y + 30, s.ring, "soft");
    g += circle(s.r, y + 30, s.rad ?? 8, s.closed ? "off" : "bluebox");
  }
  if (s.leak) g += chip(s.r! + 52, y + 30, 44, "누수", "act", "sm b inv");
  if (s.e !== null) g += chip(s.e, y - 30, 44, "예외", "act", "sm b inv");
  return g;
}

const board = (head: string, ls: (L | null)[]) =>
  text(340, 22, head, "h") + ls.map((s, i) => lane(i, s)).join("");

export const viz: NetViz = {
  title: "use 는 정상과 예외 모두에서 닫는다",
  label:
    "자원 토큰이 열기, 블록, 닫기를 지나며 use 와 try/finally 는 예외가 나도 닫지만, close 만 호출하면 예외 때 닫기를 건너뛰어 자원이 열린 채 남는 애니메이션",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const s1 = frames(6, (_, k) => {
      const x =
        k < 3
          ? lerp(OPEN, BLOCK, (k + 1) / 3)
          : lerp(BLOCK, CLOSE, (k - 2) / 3);
      const l: L = {
        ...L0,
        r: x,
        closed: k >= 5,
        close: k >= 5 ? "done" : "idle",
      };
      return board("정상 종료", [l, l, l]);
    });
    const good = (k: number): L => {
      const r =
        k < 3
          ? lerp(OPEN, BLOCK, (k + 1) / 3)
          : k < 7
            ? BLOCK + (k > 3 ? (CLOSE - BLOCK) * Math.min(1, (k - 3) / 3) : 0)
            : CLOSE;
      return {
        r,
        closed: k >= 6,
        close: k >= 6 ? "done" : "idle",
        e: k < 3 ? null : k < 7 ? BLOCK : lerp(BLOCK, OUT, (k - 6) / 3),
        ring: 0,
        leak: false,
      };
    };
    const s2 = frames(10, (_, k) => {
      const l = good(k);
      return board("예외 발생", [l, l, { ...L0 }]);
    });
    const GOOD = good(9);
    const s3 = frames(11, (_, k) => {
      const r = k < 3 ? lerp(OPEN, BLOCK, (k + 1) / 3) : BLOCK;
      const l: L = {
        r,
        closed: false,
        close: k >= 5 ? "skip" : "idle",
        e:
          k < 3
            ? null
            : k < 4
              ? BLOCK
              : lerp(BLOCK, OUT, Math.min(1, (k - 3) / 4)),
        ring: k >= 8 ? (k % 2 ? 13 : 10) : 0,
        leak: k >= 8,
      };
      return board("예외 발생", [GOOD, GOOD, l]);
    });
    return [
      play(
        frames(6, (_, k) =>
          board(
            "",
            [L0, L0, L0].map((l, i) =>
              k >= 2 * i
                ? { ...l, rad: Math.min(8, 3 + 2.5 * (k - 2 * i)) }
                : SHOWN
            )
          )
        ),
        "자원 토큰이 열기에서 생겨 블록을 거쳐 닫기로 향하는 세 줄이 놓입니다."
      ),
      play(s1, "예외가 없으면 세 방식 모두 자원을 닫습니다."),
      play(s2, "예외가 나도 use 와 try/finally 는 닫기를 실행합니다.", 200),
      play(
        s3,
        "finally 없이 close 만 호출하면 예외 때 닫기를 건너뛰어 자원이 열린 채 남습니다.",
        200
      ),
    ];
  },
};
