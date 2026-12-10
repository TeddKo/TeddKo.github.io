import { circle, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, frames, play } from "./ek1Kit.ts";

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
    target: "가정",
    ex: "AssertionError",
    alwaysOn: false,
  },
];

/** assert 는 JVM -ea 가 켜져 있을 때만 실패한다. */
export const fails = (g: Guard, ea: boolean) => g.alwaysOn || ea;

const RY = (i: number) => 60 + i * 62;
const GL = 190;
const GR = 330;

type Row = {
  tok: number | null;
  gate: "idle" | "fire" | "off";
  ex: number | null;
  end?: boolean;
};
const R0: Row = { tok: 100, gate: "idle", ex: null };

function row(i: number, r: Row | null): string {
  if (!r) return "";
  const y = RY(i);
  const gd = GUARDS[i];
  let g = text(14, y + 4, gd.target, "b", "start");
  if (r.tok !== null) g += chip(r.tok, y, 44, "false", "box", "mono sm b");
  g += rect(
    GL,
    y - 22,
    GR - GL,
    44,
    r.gate === "fire" ? "act" : r.gate === "off" ? "off" : "box",
    6
  );
  g += text(
    (GL + GR) / 2,
    y + 4,
    gd.fn + "(조건)",
    r.gate === "fire"
      ? "mono sm b inv"
      : r.gate === "off"
        ? "mono sm mut"
        : "mono sm b"
  );
  if (r.ex !== null) {
    const w = gd.ex.length * 7 + 14;
    g += chip(
      lerp(339, 440, r.ex) + w / 2,
      y,
      w,
      gd.ex,
      "act",
      "mono sm b inv"
    );
  }
  if (r.end) g += text(628, y + 4, "계속", "sm mut", "start");
  return g;
}

function toggle(ea: number): string {
  return (
    rect(20, 214, 44, 22, ea >= 1 ? "cmp" : "off", 11) +
    circle(lerp(31, 53, ea), 225, 8, "box") +
    text(76, 229, "-ea", "mono sm b", "start")
  );
}

const table = (rows: (Row | null)[], ea: number) =>
  rows.map((r, i) => row(i, r)).join("") + toggle(ea);

const FIRED: Row = { tok: null, gate: "fire", ex: 1 };

function cast(k: number): string {
  const x = lerp(80, 480, Math.min(1, (k + 1) / 9));
  const out = x - 42 >= GR + 10;
  const label = out ? "x: String" : "x: String?";
  let g = chip(
    x,
    125,
    out ? 76 : 84,
    label,
    out ? "cmp" : "box",
    "mono sm b" + (out ? " hot" : "")
  );
  g +=
    rect(GL, 100, 150, 50, "box", 6) +
    text(265, 129, "requireNotNull(x)", "mono sm b");
  g +=
    rect(540, 100, 100, 50, k >= 9 ? "cmp" : "box", 6) +
    text(590, 129, "x.length", "mono sm b" + (k >= 9 ? " hot" : ""));
  return g;
}

export const viz: NetViz = {
  title: "require, check, assert 는 어떤 예외로 실패하나",
  label:
    "거짓 조건이 require 는 IllegalArgumentException, check 는 IllegalStateException 이 되고, assert 는 -ea 를 켠 뒤에만 AssertionError 가 되며, 통과한 널 가능 값은 스마트 캐스트되는 애니메이션",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const s1 = frames(9, (_, k) => {
      const t4 = Math.min(1, (k + 1) / 4);
      const fired = k >= 4;
      const mk = (): Row =>
        fired
          ? { tok: null, gate: "fire", ex: (k - 3) / 5 }
          : { tok: lerp(100, 250, t4), gate: "idle", ex: null };
      const last = (k + 1) / 9;
      return table(
        [
          mk(),
          mk(),
          { tok: lerp(100, 600, last), gate: "off", ex: null, end: k === 8 },
        ],
        0
      );
    });
    const s2 = [
      ...frames(3, t => table([FIRED, FIRED, { ...R0, gate: "off" }], t)),
      ...frames(8, (_, k) => {
        const third: Row =
          k < 4
            ? { tok: lerp(100, 250, (k + 1) / 4), gate: "idle", ex: null }
            : { tok: null, gate: "fire", ex: (k - 3) / 4 };
        return table([FIRED, FIRED, third], 1);
      }),
    ];
    return [
      play(
        frames(7, (_, k) =>
          table(
            [R0, R0, R0].map((r, i) =>
              k >= 2 * i
                ? { ...r, tok: lerp(64, 100, Math.min(1, (k - 2 * i + 1) / 3)) }
                : null
            ),
            0
          )
        ),
        "거짓 조건 세 개가 차례로 각각 require, check, assert 앞에 놓입니다."
      ),
      play(s1, "require 와 check 는 예외로 바뀌고 assert 는 그냥 통과합니다."),
      play(s2, "-ea 를 켜야 assert 도 AssertionError 를 던집니다."),
      play(
        frames(10, (_, k) => cast(k)),
        "x: String? 칩이 requireNotNull 을 지나 x: String 으로 바뀝니다."
      ),
    ];
  },
};
