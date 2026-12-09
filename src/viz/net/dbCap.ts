import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

export type Mode = "CP" | "AP";
export const LATEST = "v2";
export const STALE = "v1";
/** 분할 중 끊긴 쪽 복제본 B 가 읽기를 받을 때: C 를 택하면 거부, A 를 택하면 이전 값으로 응답한다. */
export const readDuringPartition = (mode: Mode) =>
  mode === "CP" ? { ok: false, value: null } : { ok: true, value: STALE };
/** 평상시 쓰기 응답까지 거치는 단계. 동기 복제는 복제본 확인까지 기다린다. */
export const ackSteps = (sync: boolean) =>
  sync
    ? ["쓰기 요청", "A 저장", "B 복제 확인", "응답"]
    : ["쓰기 요청", "A 저장", "응답"];

const node = (x: number, name: string, v: string, cls = "box") =>
  rect(x, 110, 150, 70, cls, 8) +
  text(x + 75, 138, name, "b" + (cls === "cmp" ? " hot" : "")) +
  text(x + 75, 166, v, "mono b");

const AX = 60;
const BX = 470;

type S = {
  a: string;
  b: string;
  cut?: boolean;
  repl?: boolean;
  write?: boolean;
  read?: "ok" | "no" | "stale";
  note?: string;
};

function draw(s: S): string {
  let g =
    node(AX, "리더 A", s.a, s.write ? "cmp" : "box") +
    node(BX, "복제본 B", s.b, s.read ? "cmp" : "box");
  g += line(AX + 150, 145, BX, 145, s.cut ? "wire dash" : "wire ink");
  if (s.cut)
    g +=
      text(340, 134, "분할", "b hot") +
      line(320, 138, 360, 158, "wire hot") +
      line(360, 138, 320, 158, "wire hot");
  if (s.repl) g += arrow(AX + 154, 160, BX - 4, 160, "wire hot");
  if (s.write)
    g +=
      rect(AX + 25, 20, 100, 32, "box") +
      text(AX + 75, 41, "쓰기 " + LATEST, "b") +
      arrow(AX + 75, 54, AX + 75, 108, "wire hot");
  if (s.read) {
    g +=
      rect(BX + 25, 20, 100, 32, "box") +
      text(BX + 75, 41, "읽기", "b") +
      arrow(BX + 75, 54, BX + 75, 108, "wire blue");
    const ok = s.read !== "no";
    g +=
      rect(BX + 5, 196, 140, 30, ok ? "box" : "off", 6) +
      text(
        BX + 75,
        216,
        ok ? "응답 " + s.b : "요청 거부",
        "b" + (ok ? "" : " hot")
      );
  }
  if (s.note) g += text(340, 252, s.note, "b hot");
  return g;
}

const chip = (x: number, y: number, w: number, label: string, cls: string) =>
  rect(x, y, w, 34, cls, 6) + text(x + w / 2, y + 22, label, "b");

function steps(sync: boolean, later: boolean): string {
  const st = ackSteps(sync);
  const w = 130;
  let g = text(
    16,
    40,
    sync
      ? "동기 복제: B 확인까지 기다림"
      : "비동기 복제: A 에만 쓰고 바로 응답",
    "h",
    "start"
  );
  st.forEach((l, i) => {
    const x = 16 + i * 160;
    g += chip(x, 70, w, l, i === 2 && sync ? "cmp" : "box");
    if (i < st.length - 1) g += arrow(x + w, 87, x + 160, 87, "wire ink");
  });
  g += text(
    16,
    134,
    "응답까지 " + st.length + "단계",
    "b" + (sync ? " hot" : ""),
    "start"
  );
  if (later) {
    g +=
      chip(16 + 2 * 160, 160, w, "B 복제(나중)", "off") +
      arrow(16 + 1 * 160 + 65, 106, 16 + 2 * 160 + 65, 158, "wire dash");
    g += text(
      16,
      184,
      "응답 직후 B 를 읽으면 " + STALE + " 일 수 있음",
      "b hot",
      "start"
    );
  }
  return g;
}

const pacelc = () => {
  let g =
    rect(40, 40, 280, 150, "panel", 8) + rect(360, 40, 280, 150, "panel", 8);
  g += text(180, 76, "분할 시 (P)", "h") + text(500, 76, "평상시 (Else)", "h");
  g += rect(70, 100, 100, 44, "box", 6) + text(120, 128, "가용성 A", "b");
  g += rect(190, 100, 100, 44, "box", 6) + text(240, 128, "일관성 C", "b");
  g += rect(390, 100, 100, 44, "box", 6) + text(440, 128, "지연 L", "b");
  g += rect(510, 100, 100, 44, "box", 6) + text(560, 128, "일관성 C", "b");
  g +=
    text(180, 172, "하나를 고른다", "sm mut") +
    text(500, 172, "하나를 고른다", "sm mut");
  return g + text(340, 232, "PACELC = P 면 A/C, 아니면(E) L/C", "b hot");
};

export const viz: NetViz = {
  title: "분할 땐 일관성과 가용성, 평상시엔 지연과 일관성",
  label:
    "네트워크 분할 시 일관성을 택하면 요청을 거부하고 가용성을 택하면 이전 값을 응답하며, 평상시에는 동기 복제가 지연을 늘리는 과정(CAP, PACELC)",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const cp = readDuringPartition("CP");
    const ap = readDuringPartition("AP");
    return [
      {
        svg: draw({ a: LATEST, b: LATEST, write: true, repl: true }),
        caption:
          "분할이 없으면 A 에 쓴 v2 가 B 로 복제되어 어디서 읽어도 최신입니다. 일관성과 가용성을 둘 다 가집니다.",
      },
      {
        svg: draw({
          a: LATEST,
          b: STALE,
          cut: true,
          write: true,
          note: "A 와 B 가 끊겨 v2 가 B 에 닿지 못합니다",
        }),
        caption:
          "리더 A 와 복제본 B 사이에 분할이 일어납니다. 분할은 선택이 아니라 사건이고, 이때 A 가 v2 를 받습니다.",
      },
      {
        svg: draw({
          a: LATEST,
          b: STALE,
          cut: true,
          read: cp.ok ? "ok" : "no",
          note: "C 선택: 최신을 보장 못 하면 거부",
        }),
        caption:
          "일관성(C)을 택하면 복제본 B 는 리더 A 의 최신 값을 알 수 없어 요청을 거부합니다. 가용성(A)을 포기합니다.",
      },
      {
        svg: draw({
          a: LATEST,
          b: STALE,
          cut: true,
          read: ap.ok ? "stale" : "no",
          note: "A 선택: 이전 값이라도 응답",
        }),
        caption:
          "가용성(A)을 택하면 B 는 v1 로 응답합니다. 응답은 하지만 최신이 아닙니다. 일관성(C)을 포기합니다.",
      },
      {
        svg: draw({
          a: LATEST,
          b: LATEST,
          repl: true,
          note: "분할이 풀리면 B 가 따라잡습니다",
        }),
        caption:
          "분할이 풀리면 B 가 v2 를 따라잡습니다. 시간이 지나며 값이 맞춰지는 것이 최종적 일관성입니다.",
      },
      {
        svg: steps(true, false),
        caption:
          "평상시에도 선택이 있습니다. 복제본 확인까지 기다리면 일관성은 강하지만 응답이 늦어집니다.",
      },
      {
        svg: steps(false, true),
        caption:
          "기다리지 않으면 응답은 빠르지만, 복제가 끝나기 전에 B 를 읽으면 이전 값입니다.",
      },
      {
        svg: pacelc(),
        caption:
          "정리하면 분할 시에는 가용성과 일관성, 평상시에는 지연과 일관성 중 고릅니다.",
      },
    ];
  },
};
