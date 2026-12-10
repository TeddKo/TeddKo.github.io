import {
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const RANGE = [0, 10] as const;

/** vetoable 은 검사를 통과한 값만 받아들이고 거부한 값은 이전 값을 유지한다. */
export const vetoable = (cur: number, writes: number[]) =>
  writes.reduce((v, n) => (n >= RANGE[0] && n <= RANGE[1] ? n : v), cur);

/** lazy 는 첫 접근에서만 초기화 람다를 실행한다. */
export const lazyRuns = (reads: number) => Math.min(reads, 1);

const sc = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 120,
  caption,
});

const chip = (x: number, y: number, s: string, cls = "box") =>
  x > 278 && x < 402 && y > 78 && y < 166
    ? ""
    : rect(x - 16, y - 9, 32, 18, cls, 5) +
      text(x, y + 4, s, "sm b" + (cls === "act" ? " inv" : ""));

type Pt = [number, number];
const P_OUT: Pt = [160, 125];
const GET: Pt[] = [P_OUT, [275, 97], [405, 97]];
const SET: Pt[] = [P_OUT, [275, 147], [405, 147]];

function frame(
  head: string,
  prop: string,
  d: string,
  slots: string,
  right: string
): string {
  return (
    text(340, 16, head, "b") +
    rect(30, 90, 130, 70, "box") +
    text(95, 112, prop, "mono b") +
    line(160, 125, 260, 125, "wire faint") +
    line(420, 125, 520, 125, "wire faint") +
    rect(260, 40, 160, 170, "panel", 8) +
    text(340, 62, d, "h") +
    slots +
    right
  );
}

const slot = (y: number, label: string, cls = "box") =>
  rect(275, y, 130, 34, cls) +
  text(340, y + 22, label, "mono sm b" + (cls === "act" ? " inv" : ""));

const store = (v: string) =>
  rect(520, 90, 130, 70, "box") +
  text(585, 112, "저장소", "b") +
  text(585, 142, v, "h");

const held = (v: string) => (v ? chip(95, 143, v, "cmp") : "");

function accessors(): Scene[] {
  const head = "var token by Pref";
  const base = (hl: string, a: string, b: string) =>
    frame(
      head,
      "token",
      "위임 객체",
      slot(80, "getValue", hl === "get" ? "cmp" : "box") +
        slot(130, "setValue", hl === "set" ? "cmp" : "box"),
      store(b)
    ) + held(a);
  const toStore = (path: Pt[]) => path.concat([[520, 125]]) as Pt[];
  const read: string[] = [
    ...moveAlong(
      toStore(GET),
      5,
      (x, y) => base("get", "", "A") + chip(x, y, "읽기", "act")
    ),
    ...moveAlong(
      toStore(GET).slice().reverse(),
      5,
      (x, y) => base("get", "", "A") + chip(x, y, "A", "cmp")
    ),
    base("get", "A", "A"),
  ];
  const write: string[] = [
    base("", "", "A"),
    ...moveAlong(
      toStore(SET),
      5,
      (x, y) => base("set", "", "A") + chip(x, y, "B", "act")
    ),
    base("set", "", "B"),
  ];
  return [
    sc(
      read,
      "프로퍼티를 읽으면 위임 객체의 getValue 가 저장소 값을 가져와 돌려줍니다."
    ),
    sc(write, "프로퍼티에 쓰면 setValue 로 넘어가 저장소 값이 바뀝니다."),
  ];
}

const R_BAR = { x: 532, y: 100, w: 116 };

function lazyFrame(
  runs: number,
  p: number,
  cache: string,
  hl: boolean,
  prop: string,
  flash = false,
  idle = false
): string {
  return (
    text(340, 16, "val config by lazy", "b") +
    rect(30, 90, 130, 70, "box") +
    text(95, 112, "config", "mono b") +
    held(prop) +
    line(160, 125, 260, 125, "wire faint") +
    line(420, 125, 520, 125, "wire faint") +
    rect(260, 40, 160, 170, "panel", 8) +
    text(340, 62, "lazy", "mono h") +
    slot(80, "getValue", hl ? "cmp" : "box") +
    rect(275, 130, 130, 34, flash ? "act" : cache ? "cmp" : "off") +
    text(
      340,
      152,
      cache ? "캐시 " + cache : "캐시 비어 있음",
      flash ? "sm b inv" : "sm b"
    ) +
    rect(520, 60, 140, 120, idle ? "off" : "panel", 8) +
    text(590, 82, "초기화 람다", "b") +
    rect(R_BAR.x, R_BAR.y, R_BAR.w, 14, "panel", 3) +
    (p > 0 ? rect(R_BAR.x, R_BAR.y, R_BAR.w * p, 14, "bluebox", 3) : "") +
    text(590, 150, "실행 " + runs + "회", "b")
  );
}

function lazyScenes(): Scene[] {
  const toBar: Pt[] = [P_OUT, [275, 97], [405, 97], [520, 107]];
  const first: string[] = [
    ...moveAlong(
      toBar,
      4,
      (x, y) => lazyFrame(0, 0, "", true, "") + chip(x, y, "읽기", "act")
    ),
    ...tween(4, p => lazyFrame(p === 1 ? lazyRuns(1) : 0, p, "", true, "")),
    ...moveAlong(
      [
        [520, 107],
        [340, 147],
      ],
      2,
      (x, y) => lazyFrame(lazyRuns(1), 1, "", true, "") + chip(x, y, "C", "cmp")
    ),
    ...moveAlong(
      [[340, 147], [275, 147], P_OUT],
      3,
      (x, y) =>
        lazyFrame(lazyRuns(1), 1, "C", true, "") + chip(x, y, "C", "cmp")
    ),
    lazyFrame(lazyRuns(1), 1, "C", false, "C"),
  ];
  const hit: Pt = [262, 147];
  const second: string[] = [
    ...moveAlong(
      [P_OUT, hit],
      3,
      (x, y) =>
        lazyFrame(lazyRuns(2), 1, "C", false, "", false, true) +
        chip(x, y, "읽기", "act")
    ),
    lazyFrame(lazyRuns(2), 1, "C", false, "", true, true),
    lazyFrame(lazyRuns(2), 1, "C", false, "", true, true),
    ...moveAlong(
      [hit, P_OUT],
      3,
      (x, y) =>
        lazyFrame(lazyRuns(2), 1, "C", false, "", false, true) +
        chip(x, y, "C", "cmp")
    ),
    lazyFrame(lazyRuns(2), 1, "C", false, "C", false, true),
  ];
  return [
    sc(
      first,
      "첫 접근에서만 초기화 람다가 실행되고 그 결과가 캐시에 저장됩니다."
    ),
    sc(
      second,
      "두 번째 접근은 캐시 값을 바로 돌려줘서 실행 횟수는 그대로입니다."
    ),
  ];
}

const gx = (v: number) => 520 + (130 * v) / RANGE[1];

function vetoFrame(v: number, gate: string, extra: string): string {
  return (
    text(340, 16, "var volume by Delegates.vetoable", "b") +
    rect(30, 90, 130, 70, "box") +
    text(95, 112, "volume", "mono b") +
    line(160, 125, 260, 125, "wire faint") +
    rect(260, 40, 160, 170, "panel", 8) +
    text(340, 62, "vetoable", "mono h") +
    slot(80, "0..10 검사", gate) +
    rect(520, 100, 130, 14, "panel", 3) +
    text(520, 134, RANGE[0], "sm mut", "start") +
    text(650, 134, RANGE[1], "sm mut", "end") +
    text(585, 84, "현재 " + Math.round(v), "h") +
    circle(gx(v), 107, 7, "bluebox") +
    extra
  );
}

function vetoScene(): Scene {
  const out: Pt[] = [P_OUT, [275, 97]];
  const bounce: Pt[] = [P_OUT, [246, 97]];
  const through: Pt[] = [
    [275, 97],
    [405, 97],
    [520, 107],
  ];
  const end = vetoable(5, [7, 12]);
  const f: string[] = [
    ...moveAlong(out, 2, (x, y) => vetoFrame(5, "box", chip(x, y, "7", "act"))),
    ...moveAlong(through, 3, (x, y) =>
      vetoFrame(5, "cmp", chip(x, y, "7", "cmp"))
    ),
    ...tween(2, t => vetoFrame(lerp(5, vetoable(5, [7]), t), "cmp", "")),
    ...moveAlong(bounce, 2, (x, y) =>
      vetoFrame(7, "box", chip(x, y, "12", "act"))
    ),
    vetoFrame(7, "act", chip(246, 97, "12", "act")),
    ...moveAlong([[246, 97], P_OUT], 2, (x, y) =>
      vetoFrame(7, "act", chip(x, y, "12", "act"))
    ),
    vetoFrame(end, "box", ""),
  ];
  return sc(
    f,
    "범위 안의 7 은 받아들여 값이 바뀌고 범위 밖의 12 는 거부되어 7 이 그대로 남습니다."
  );
}

export const viz: NetViz = {
  title: "프로퍼티 위임은 읽기와 쓰기를 위임 객체로 넘긴다",
  label:
    "프로퍼티 읽기는 getValue, 쓰기는 setValue 로 위임 객체에 넘어가고, lazy 는 첫 접근에서만 초기화하며, vetoable 은 범위 밖 값을 거부하는 애니메이션",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const [read, write] = accessors();
    const [first, second] = lazyScenes();
    return [read, write, first, second, vetoScene()];
  },
};
