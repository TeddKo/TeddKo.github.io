import { circle, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, go, hold, sc, type Pt } from "./ksealedKit.ts";

const OK: Pt = [95, 70];
const FAIL: Pt = [95, 190];
const OK2: Pt = [OK[0] + 100, OK[1]];
const FAIL2: Pt = [FAIL[0] + 100, FAIL[1]];
const SLOT_S: Pt = [540, 70];
const SLOT_I: Pt = [540, 190];
const EDGE = 420;

const slot = (p: Pt, label: string, cls: string) =>
  chip(p[0], p[1], 150, label, cls, 30);

const sources = (ok = true, fail = true) =>
  (ok
    ? chip(OK[0], OK[1], 96, "Ok<String>") +
      text(OK[0], OK[1] + 28, "Outcome<String>", "sm mut")
    : "") +
  (fail
    ? chip(FAIL[0], FAIL[1], 70, "Fail") +
      text(FAIL[0], FAIL[1] + 28, "Outcome<Nothing>", "sm mut")
    : "");

type O = {
  s?: string;
  i?: string;
  mover?: [Pt, string, number?];
  note?: string;
};

const slots = (head: string, o: O) => {
  let g = text(16, 24, head, "h", "start") + sources();
  g += slot(SLOT_S, "Outcome<String>", o.s ?? "box");
  g += slot(SLOT_I, "Outcome<Int>", o.i ?? "box");
  if (o.note) g += text(SLOT_I[0], SLOT_I[1] + 36, o.note, "sm hot b");
  if (o.mover)
    g += chip(o.mover[0][0], o.mover[0][1], o.mover[2] ?? 96, o.mover[1]);
  return g;
};

const okScene = () => {
  const h = "Ok<String> 넣기";
  const to: Pt = [EDGE, OK[1]];
  const bad: Pt = [EDGE, 176];
  const m = (p: Pt) => ({ mover: [p, "Ok<String>"] as [Pt, string] });
  const wrong = { s: "cmp", note: "타입 불일치" };
  return [
    slots(h, m(OK2)),
    ...go([OK2, to], 5).map(p => slots(h, m(p))),
    ...hold(slots(h, { s: "cmp" }), 2),
    ...go([OK2, bad], 5).map(p => slots(h, { ...m(p), s: "cmp" })),
    slots(h, { ...m(bad), ...wrong }),
    ...go([bad, OK2], 3).map(p => slots(h, { ...m(p), ...wrong })),
    ...hold(slots(h, wrong), 2),
  ];
};

const failScene = () => {
  const h = "Fail 넣기";
  const m = (p: Pt) => ({ mover: [p, "Fail", 70] as [Pt, string, number] });
  const up: Pt = [EDGE, 80];
  const flat: Pt = [EDGE, FAIL[1]];
  return [
    slots(h, m(FAIL2)),
    ...go([FAIL2, up], 5).map(p => slots(h, m(p))),
    ...hold(slots(h, { s: "cmp" }), 1),
    ...go([FAIL2, flat], 5).map(p => slots(h, { ...m(p), s: "cmp" })),
    ...hold(slots(h, { s: "cmp", i: "cmp" }), 3),
  ];
};

const BX = 335;
const unwrap = (head: string, ro: number, rf: number, mv = "", outs = "") =>
  text(16, 24, head, "h", "start") +
  rect(250, 28, 170, 214, "panel", 8) +
  text(BX, 46, "getOrNull", "h") +
  chip(BX, 70, 110, "Ok", ro ? "cmp" : "box") +
  chip(BX, 190, 110, "Fail", rf ? "cmp" : "box") +
  outs +
  mv;

const getOrNull = () => {
  const s: string[] = [];
  const h = "getOrNull 호출";
  const src = (ok: boolean, fail: boolean) =>
    (ok ? chip(OK[0], OK[1], 96, "Ok<String>") : "") +
    (fail ? chip(FAIL[0], FAIL[1], 70, "Fail") : "");
  const out = (v: boolean, n: boolean) =>
    (v ? chip(590, 70, 70, "값", "bluebox") : "") +
    (n ? chip(590, 190, 70, "null", "bluebox") : "");
  for (const p of go([OK, [222, 70]], 2))
    s.push(
      unwrap(h, 0, 0, chip(p[0], p[1], 96, "Ok<String>") + src(false, true))
    );
  s.push(unwrap(h, 1, 0, src(false, true)));
  for (const p of go(
    [
      [400, 70],
      [590, 70],
    ],
    3
  ))
    s.push(
      unwrap(h, 1, 0, src(false, true) + chip(p[0], p[1], 70, "값", "bluebox"))
    );
  for (const p of go([FAIL, [222, 190]], 2))
    s.push(unwrap(h, 1, 0, chip(p[0], p[1], 70, "Fail") + out(true, false)));
  s.push(unwrap(h, 1, 1, out(true, false)));
  for (const p of go(
    [
      [400, 190],
      [590, 190],
    ],
    3
  ))
    s.push(
      unwrap(
        h,
        1,
        1,
        out(true, false) + chip(p[0], p[1], 70, "null", "bluebox")
      )
    );
  return [...s, ...hold(unwrap(h, 1, 1, out(true, true)), 2)];
};

const hierarchy = () => {
  const s: string[] = [];
  const h = "Outcome 계층";
  const P: Pt = [340, 56];
  const A: Pt = [200, 160];
  const B: Pt = [480, 160];
  const frame = (ok: number, fail: number, dot?: Pt) => {
    let g =
      text(16, 24, h, "h", "start") +
      chip(P[0], P[1], 230, "sealed class Outcome<out T>", "cmp", 30);
    if (ok)
      g +=
        line(P[0], P[1] + 15, A[0], A[1] - 13, "wire faint") +
        chip(A[0], A[1], 110, "Ok<T>", "cmp");
    if (ok > 1)
      g +=
        chip(A[0] + 85, A[1], 36, "T", "bluebox", 22) +
        text(A[0], A[1] + 30, "Outcome<T>", "sm mut");
    if (fail)
      g +=
        line(P[0], P[1] + 15, B[0], B[1] - 13, "wire faint") +
        chip(B[0], B[1], 110, "Fail", "cmp");
    if (fail > 1)
      g +=
        chip(B[0] + 105, B[1], 84, "Throwable", "bluebox", 22) +
        text(B[0], B[1] + 30, "Outcome<Nothing>", "sm mut");
    return g + (dot ? circle(dot[0], dot[1], 5, "act") : "");
  };
  for (const d of go(
    [
      [P[0], P[1] + 15],
      [A[0], A[1] - 13],
    ],
    4
  ))
    s.push(frame(0, 0, d));
  s.push(frame(1, 0), frame(2, 0));
  for (const d of go(
    [
      [P[0], P[1] + 15],
      [B[0], B[1] - 13],
    ],
    4
  ))
    s.push(frame(2, 0, d));
  s.push(frame(2, 1), ...hold(frame(2, 2), 2));
  return s;
};

export const viz: NetViz = {
  title: "Ok 와 Fail 이 Outcome<T> 자리에 들어가는 방식",
  label:
    "Outcome 의 Ok 와 Fail 구조, Ok<String> 과 Fail 이 Outcome<String> 과 Outcome<Int> 자리에 들어가는 과정과 getOrNull 이 값 또는 null 을 돌려주는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      sc(
        "Ok 는 값 T 를, Fail 은 예외를 들고 있고 Fail 은 Outcome<Nothing> 을 상속합니다.",
        hierarchy()
      ),
      sc(
        "Ok<String> 은 Outcome<String> 자리에 들어가고 Outcome<Int> 자리에서는 막힙니다.",
        okScene()
      ),
      sc(
        "Fail 은 Outcome<String> 자리에도 Outcome<Int> 자리에도 들어갑니다.",
        failScene()
      ),
      sc(
        "getOrNull 은 Ok 이면 값을, Fail 이면 null 을 돌려줍니다.",
        getOrNull()
      ),
    ];
  },
};
