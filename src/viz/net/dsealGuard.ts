import {
  arrow,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { badge } from "./dsealKit.ts";

export type Val = { kind: "Ok" | "Err"; value?: number };
export type Case = { kind: "Ok" | "Err"; min?: number };

/** 위에서부터 처음 맞는 케이스의 번호. 가드가 실패하면 다음 케이스로 넘어가고 없으면 -1. */
export const route = (v: Val, cases: Case[]) =>
  cases.findIndex(
    c => c.kind === v.kind && (c.min === undefined || (v.value ?? 0) > c.min)
  );

/** 완전성 판정에서 가드 붙은 케이스는 빠지므로, 가드 없는 케이스가 없는 타입. */
export const uncoveredTypes = (cases: Case[]) =>
  (["Ok", "Err"] as const).filter(
    t => !cases.some(c => c.kind === t && c.min === undefined)
  );

export const CASES: Case[] = [
  { kind: "Ok", min: 100 },
  { kind: "Ok" },
  { kind: "Err" },
];

const ROW = [85, 140, 195];
const GX = 300;
const STEPS = 140;
const SRC: [number, number] = [60, 140];

type Chip = { label: string; cls: string };
const OK150: Chip = { label: "Ok 150", cls: "bluebox" };
const OK50: Chip = { label: "Ok 50", cls: "bluebox" };
const OK: Chip = { label: "Ok", cls: "bluebox" };
const ERR: Chip = { label: "Err", cls: "act" };

const chip = (x: number, y: number, c: Chip) =>
  rect(x - 27, y - 11, 54, 22, c.cls, 6) + text(x, y + 4, c.label, "sm b inv");

type F = {
  head: string;
  gate: string;
  cases: (Case | null)[];
  slots: (Chip | null)[];
  mv?: [number, number, Chip];
  verdict?: boolean;
  note?: boolean;
};

const caseName = (c: Case) =>
  c.kind + (c.min === undefined ? "" : " (값 > 100)");

function frame(f: F): string {
  const miss = f.cases.findIndex(c => c === null);
  let g =
    text(60, 52, f.head, "h") +
    text(366, 52, "switch", "h", "start") +
    rect(350, 30, 300, 190, "panel", 8);
  ROW.forEach((c, i) => {
    g += arrow(92, 140, i === 0 ? 326 : 362, c, "wire faint");
  });
  g += rect(330, 68, 16, 34, f.gate, 4) + text(338, 64, "가드", "sm mut");
  if (f.note) g += text(338, 118, "통과 보장 없음", "sm mut");
  ROW.forEach((c, i) => {
    const k = f.cases[i];
    g += rect(
      366,
      c - 17,
      274,
      34,
      k === null ? "off" : f.slots[i] ? "cmp" : "box",
      6
    );
    const s = f.slots[i];
    if (s) g += chip(396, c, s);
    g +=
      k === null
        ? text(386, c + 4, "(케이스 없음)", "mut", "start")
        : text(436, c + 4, caseName(k), "b", "start");
  });
  if (f.mv) g += chip(f.mv[0], f.mv[1], f.mv[2]);
  if (f.verdict) {
    const left = f.cases.filter((c): c is Case => c !== null);
    g += badge(556, 38, miss < 0 && uncoveredTypes(left).length === 0);
  }
  return g;
}

const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEPS,
  caption,
});

export const viz: NetViz = {
  title: "가드가 붙은 케이스에서 값이 흘러가는 길",
  label:
    "Ok 150 은 가드 케이스를 통과하고 Ok 50 은 가드에서 떨어져 두 번째 Ok 케이스로 가며, 가드 없는 Ok 케이스를 지우면 Ok 타입이 들어갈 곳이 없어 컴파일 오류가 난다",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const none: (Chip | null)[] = [null, null, null];
    const cases: (Case | null)[] = CASES;
    const val = "Result 값";
    const typ = "Result 하위 타입";

    const run = (
      v: Val,
      chipv: Chip,
      slotsBefore: (Chip | null)[],
      gateBefore: string,
      steps: string[]
    ) => {
      const to = route(v, CASES);
      const open = to === 0;
      const at = (x: number, y: number, gate: string, slots = slotsBefore) =>
        steps.push(frame({ head: val, gate, cases, slots, mv: [x, y, chipv] }));
      moveAlong([SRC, [GX, ROW[0]]], 3, (x, y) => at(x, y, gateBefore));
      at(GX, ROW[0], gateBefore);
      at(GX, ROW[0], open ? "cmp" : "act");
      if (open)
        moveAlong(
          [
            [GX, ROW[0]],
            [396, ROW[0]],
          ],
          4,
          (x, y) => at(x, y, "cmp")
        );
      else
        moveAlong(
          [
            [GX, ROW[0]],
            [GX, ROW[to]],
            [396, ROW[to]],
          ],
          5,
          (x, y) => at(x, y, "act")
        );
      return to;
    };

    const s1: string[] = [];
    const t1 = run({ kind: "Ok", value: 150 }, OK150, none, "box", s1);
    const a1 = none.map((_, i) => (i === t1 ? OK150 : null));
    s1.push(frame({ head: val, gate: "cmp", cases, slots: a1 }));
    scenes.push(
      sc(
        s1,
        "Ok 150 은 문 앞에서 멈췄다가 가드가 열린 뒤 첫 번째 케이스에 들어갑니다."
      )
    );

    const s2: string[] = [];
    const t2 = run({ kind: "Ok", value: 50 }, OK50, a1, "cmp", s2);
    const a2 = a1.map((c, i) => (i === t2 ? OK50 : c));
    s2.push(frame({ head: val, gate: "act", cases, slots: a2 }));
    scenes.push(
      sc(
        s2,
        "Ok 50 은 가드가 막아 아래 칸으로 떨어지고 두 번째 케이스에 들어갑니다."
      )
    );

    const s3: string[] = [];
    const typeFlow = (
      c: Chip,
      k: (Case | null)[],
      slots: (Chip | null)[],
      stop: number,
      steps: string[]
    ) => {
      const guarded = c.label === "Ok";
      const pts: [number, number][] = guarded
        ? [SRC, [GX, ROW[0]], [GX, ROW[1]], [stop, ROW[1]]]
        : [SRC, [GX, ROW[2]], [stop, ROW[2]]];
      moveAlong(pts, guarded ? 8 : 6, (x, y) =>
        steps.push(
          frame({
            head: typ,
            gate: "off",
            cases: k,
            slots,
            mv: [x, y, c],
            note: guarded && y < ROW[1],
          })
        )
      );
    };
    typeFlow(OK, cases, none, 396, s3);
    const b1: (Chip | null)[] = [null, OK, null];
    typeFlow(ERR, cases, b1, 396, s3);
    s3.push(
      frame({
        head: typ,
        gate: "off",
        cases,
        slots: [null, OK, ERR],
        verdict: true,
        note: true,
      })
    );
    scenes.push(
      sc(
        s3,
        "값 없는 Ok 칩은 가드 칸을 지나쳐 아래 Ok 케이스에 들어가고, Err 칩은 세 번째 케이스에 들어갑니다."
      )
    );

    const s4: string[] = [];
    const cut: (Case | null)[] = [CASES[0], null, CASES[2]];
    const a4: (Chip | null)[] = [null, null, ERR];
    s4.push(
      frame({
        head: typ,
        gate: "off",
        cases,
        slots: [null, OK, ERR],
        note: true,
      })
    );
    s4.push(
      frame({
        head: typ,
        gate: "off",
        cases: cut,
        slots: a4,
        verdict: true,
        note: true,
      })
    );
    const flow = (steps: [number, number][]) =>
      moveAlong(steps, 6, (x, y) =>
        s4.push(
          frame({
            head: typ,
            gate: "off",
            cases: cut,
            slots: a4,
            mv: [x, y, OK],
            verdict: true,
            note: y < ROW[1],
          })
        )
      );
    flow([SRC, [GX, ROW[0]], [GX, ROW[1]], [326, ROW[1]]]);
    [300, 326, 302].forEach(x =>
      s4.push(
        frame({
          head: typ,
          gate: "off",
          cases: cut,
          slots: a4,
          mv: [x, ROW[1], OK],
          verdict: true,
          note: true,
        })
      )
    );
    scenes.push(
      sc(
        s4,
        "Ok 케이스가 지워지는 순간 오류가 뜨고, Ok 칩은 가드 칸을 지나쳐 내려가지만 들어갈 칸이 없어 튕깁니다."
      )
    );
    return scenes;
  },
};
