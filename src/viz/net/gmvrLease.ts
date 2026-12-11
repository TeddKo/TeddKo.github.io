import {
  circle,
  lerp,
  rect,
  text,
  tween,
  moveAlong,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { commit, legendDot, link, tag, tagW, type P } from "./gmvrKit.ts";

const ROW = 70;
const FORK: P = [470, 124];
const MINI_Y = 76;
const MINI_X = [36, 76, 116];
const L_POS: P = [36, 128];
const STEP = 100;
const GATE: P = [296, 100];
const GL: P = [254, 112];
const GR: P = [338, 100];
const slotX = (i: number) => 400 + i * 70;
const TW_F = tagW("feature");
const TW_O = tagW("origin/feature");
const TIP: P[] = [0, 1, 2].map(i => [slotX(i), ROW + 36] as P);
const TIP_L: P = [FORK[0] + 22 + TW_F / 2, FORK[1]];
const REC: P[] = MINI_X.map(x => [x + 22 + TW_O / 2, MINI_Y] as P);
const L_TAG: P = [L_POS[0] + 22 + TW_F / 2, L_POS[1]];
const PUSH0: P = [L_TAG[0] + TW_F / 2 + 4, L_TAG[1]];
const mid = (a: P, b: P, t = 0.5): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

/** --force-with-lease: 원격 끝이 내 remote-tracking 기록과 같을 때만 통과. */
export const lease = (remoteTip: string, record: string): boolean =>
  remoteTip === record;
/** --force-if-includes: 원격 끝이 내 로컬 reflog 에서 도달 가능해야 통과. */
export const includes = (remoteTip: string, reflog: string[]): boolean =>
  reflog.includes(remoteTip);

type Chip = { id: string; cls: string };
type O = {
  head: string;
  remote: Chip[];
  fork?: boolean;
  tip: P;
  rec: P;
  mini: number;
  gate?: "same" | "diff" | "";
  extra?: string;
  reflog?: boolean;
  mate?: boolean;
  note?: string;
};

const pts = (path: P[], n: number) => moveAlong(path, n, (x, y) => [x, y] as P);
const dot = (p: P, cls = "act") => circle(p[0], p[1], 5, cls);

function G(o: O): string {
  let g = text(340, 14, o.head, "h");
  g +=
    rect(10, 22, 240, 134, "panel", 8) +
    text(20, 38, "내 로컬", "b sm mut", "start");
  g +=
    rect(340, 22, 330, 134, "panel", 8) +
    text(350, 38, "원격", "b sm mut", "start");
  for (let i = 0; i < o.mini - 1; i++)
    g += link([MINI_X[i], MINI_Y], [MINI_X[i + 1], MINI_Y], "wire faint");
  MINI_X.slice(0, o.mini).forEach(
    (x, i) => (g += commit([x, MINI_Y], "PQT"[i], "box"))
  );
  g += tag(o.rec[0], o.rec[1], "origin/feature", "bluebox");
  g += commit(L_POS, "L", "cmp") + tag(L_TAG[0], L_TAG[1], "feature");
  g +=
    rect(262, 72, 68, 56, o.gate === "same" ? "cmp" : "box", 6) +
    text(GATE[0], GATE[1] + 4, "검사", "b");
  if (o.gate === "same") g += text(GATE[0], 146, "같음", "b blue");
  if (o.gate === "diff") g += text(GATE[0], 146, "다름", "b hot");
  o.remote.forEach((r, i) => {
    if (i)
      g += link(
        [slotX(i - 1), ROW],
        [slotX(i), ROW],
        r.cls === "off" ? "wire dash" : "wire faint"
      );
  });
  if (o.fork) g += link([slotX(0), ROW], FORK, "wire");
  o.remote.forEach((r, i) => (g += commit([slotX(i), ROW], r.id, r.cls)));
  if (o.fork) g += commit(FORK, "L", "cmp");
  g += tag(o.tip[0], o.tip[1], "feature");
  if (o.mate) g += tag(620, 196, "동료");
  if (o.reflog)
    g +=
      rect(30, 190, 200, 70, "panel", 8) +
      text(130, 207, "로컬 reflog", "b sm mut") +
      commit([80, 236], "Q", "box") +
      commit([150, 236], "L", "cmp");
  g +=
    legendDot(330, 280, "push", "act") +
    legendDot(390, 280, "비교·fetch", "bluebox") +
    legendDot(480, 280, "덮어써진 커밋", "off");
  return g + (o.extra ?? "") + (o.note ?? "");
}

const P2 = (): Chip[] => [
  { id: "P", cls: "box" },
  { id: "Q", cls: "box" },
];
const P3 = (): Chip[] => [...P2(), { id: "T", cls: "box" }];
const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const toGate = (n: number): P[] => pts([PUSH0, GL], n);
const underTip: P[] = pts([GR, [GR[0] + 14, 122], [FORK[0], 122]], 4);

/** 원격 끝과 로컬 origin/feature 기록에서 점이 검사 상자로 모여 같음 또는 다름이 된다. */
function check(o: O, same: boolean, held = ""): string[] {
  const a = pts(
    [
      [o.rec[0], MINI_Y - 12],
      [o.rec[0], 56],
      [280, 56],
      [280, 72],
    ],
    4
  );
  const b = pts(
    [
      [o.tip[0] - TW_F / 2 - 4, o.tip[1]],
      [GR[0], o.tip[1]],
    ],
    4
  );
  const st = a.map((p, i) =>
    G({ ...o, extra: held + dot(p, "bluebox") + dot(b[i], "bluebox") })
  );
  st.push(G({ ...o, gate: same ? "same" : "diff", extra: held }));
  return st;
}

/** 원격 줄에서 옛 커밋이 덮어써지고 L 이 P 에서 갈라진다. 이름표가 먼저 옮겨 간다. */
function overwrite(o: O, lost: string[], from: P, note: string): string[] {
  const chips = o.remote.map(c =>
    lost.includes(c.id) ? { ...c, cls: "off" } : c
  );
  return [
    G({ ...o, remote: chips, tip: mid(from, TIP_L), note: "" }),
    G({ ...o, remote: chips, fork: true, tip: TIP_L, note }),
  ];
}

function s1(): Scene {
  const h = "--force-with-lease";
  const o: O = { head: h, remote: P2(), tip: TIP[1], rec: REC[1], mini: 2 };
  const st: string[] = [];
  toGate(3).forEach(p => st.push(G({ ...o, extra: dot(p) })));
  const ok = lease("Q", "Q");
  st.push(...check({ ...o }, ok, dot(GL)));
  const on: O = { ...o, gate: "same" };
  underTip.forEach(p => st.push(G({ ...on, extra: dot(p) })));
  st.push(...overwrite(on, ["Q"], TIP[1], ""));
  return sc(
    "--force-with-lease 는 원격 끝이 내 기록과 같을 때만 덮어씁니다.",
    st
  );
}

function s2(): Scene {
  const h = "--force-with-lease";
  const o: O = {
    head: h,
    remote: P2(),
    tip: TIP[1],
    rec: REC[1],
    mini: 2,
    mate: true,
  };
  const st: string[] = [];
  pts(
    [
      [620, 172],
      [slotX(2), ROW],
    ],
    3
  ).forEach(p => st.push(G({ ...o, extra: commit(p, "T", "cmp") })));
  const t: O = { ...o, remote: P3() };
  tween(2, v => v).forEach(v =>
    st.push(G({ ...t, tip: mid(TIP[1], TIP[2], v) }))
  );
  const at: O = { ...t, tip: TIP[2] };
  toGate(3).forEach(p => st.push(G({ ...at, extra: dot(p) })));
  const bad = lease("T", "Q");
  st.push(...check(at, bad, dot(GL)));
  const no: O = { ...at, gate: "diff" };
  toGate(3)
    .reverse()
    .forEach(p => st.push(G({ ...no, extra: dot(p) })));
  st.push(G({ ...no, note: text(190, 132, "거절", "b hot") }));
  return sc("동료가 먼저 push 하면 끝이 달라져 내 push 는 거절됩니다.", st);
}

function s3(): Scene {
  const h = "--force-with-lease";
  const o: O = {
    head: h,
    remote: P3(),
    tip: TIP[2],
    rec: REC[1],
    mini: 2,
    mate: true,
  };
  const st: string[] = [];
  const fetchNote = text(330, 196, "IDE 자동 fetch", "sm mut");
  pts(
    [
      [slotX(2), ROW + 18],
      [slotX(2), 176],
      [MINI_X[2], 176],
      [MINI_X[2], MINI_Y + 18],
    ],
    8
  ).forEach(p =>
    st.push(G({ ...o, extra: dot(p, "bluebox"), note: fetchNote }))
  );
  const got: O = { ...o, mini: 3 };
  tween(2, v => v).forEach(v =>
    st.push(G({ ...got, rec: mid(REC[1], REC[2], v), note: fetchNote }))
  );
  const at: O = { ...got, rec: REC[2] };
  toGate(3).forEach(p => st.push(G({ ...at, extra: dot(p) })));
  const ok = lease("T", "T");
  st.push(...check(at, ok, dot(GL)));
  const on: O = { ...at, gate: "same" };
  underTip.forEach(p => st.push(G({ ...on, extra: dot(p) })));
  st.push(
    ...overwrite(
      on,
      ["Q", "T"],
      TIP[2],
      text(slotX(2), 44, "T 사라짐", "b hot")
    )
  );
  return sc(
    "자동 fetch 가 내 기록을 T 로 옮겨 놓으면 검사를 통과해 T 가 덮어써집니다.",
    st
  );
}

function s4(): Scene {
  const h = "--force-with-lease --force-if-includes";
  const o: O = {
    head: h,
    remote: P3(),
    tip: TIP[2],
    rec: REC[2],
    mini: 3,
    mate: true,
    reflog: true,
  };
  const st: string[] = [];
  toGate(3).forEach(p => st.push(G({ ...o, extra: dot(p) })));
  st.push(...check(o, lease("T", "T"), dot(GL)));
  const on: O = { ...o, gate: "same" };
  const ask = text(284, 172, "reflog 에서 T 도달?", "sm mut", "start");
  pts(
    [
      [270, 132],
      [200, 188],
    ],
    3
  ).forEach(p =>
    st.push(G({ ...on, extra: dot(GL) + dot(p, "bluebox"), note: ask }))
  );
  const has = includes("T", ["Q", "L"]);
  const no = text(
    284,
    172,
    has ? "T 도달" : "T 도달 불가",
    "sm hot b",
    "start"
  );
  st.push(G({ ...on, extra: dot(GL), note: no }));
  toGate(3)
    .reverse()
    .forEach(p => st.push(G({ ...on, extra: dot(p), note: no })));
  st.push(G({ ...on, note: no + text(190, 132, "거절", "b hot") }));
  return sc(
    "--force-if-includes 는 reflog 에서 T 에 도달하지 못하면 거절합니다.",
    st
  );
}

export const viz: NetViz = {
  title: "force push 안전장치는 무엇을 비교할까",
  label:
    "--force-with-lease 가 원격 끝과 내 remote-tracking 기록이 같을 때만 덮어쓰고, 동료가 먼저 push 하면 거절하며, 자동 fetch 가 기록을 옮기면 검사를 통과하고, --force-if-includes 가 reflog 에서 도달하지 못해 거절하는 과정",
  W: 680,
  H: 290,
  scenes: () => [s1(), s2(), s3(), s4()],
};
