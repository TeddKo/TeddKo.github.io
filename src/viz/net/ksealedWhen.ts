import { circle, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, go, hold, sc, type Pt } from "./ksealedKit.ts";

const VX = 80;
const ROW_Y = [90, 130, 170, 210];
const NAMES = ["Loading", "Success", "Error"];
const LAMP: Pt = [595, 130];

type Row = [string, string];
type Val = [string, string, Pt];
type Lamp = [string, string];

const draw = (
  head: string,
  rows: (Row | null)[],
  vals: Val[],
  lamp: Lamp,
  note = ""
) => {
  let g =
    text(16, 24, head, "h", "start") +
    rect(250, 44, 230, 196, "panel", 8) +
    text(365, 64, "when", "h");
  rows.forEach((r, i) => {
    if (r) g += chip(375, ROW_Y[i], 190, r[0], r[1]);
  });
  g += chip(LAMP[0], LAMP[1], 110, lamp[0], lamp[1]);
  if (note) g += text(LAMP[0], LAMP[1] + 34, note, "sm hot b");
  for (const v of vals) g += chip(v[2][0], v[2][1], 90, v[0], v[1]);
  return g;
};

const WAIT: Lamp = ["컴파일 대기", "box"];
const PASS: Lamp = ["통과", "cmp"];
const FAIL: Lamp = ["오류", "act"];
const ROWN = ["Loading", "is Success", "is Error"];
const row = (i: number, cls = "box"): Row => [ROWN[i], cls];
const home = (i: number): Val => [NAMES[i], "box", [VX, ROW_Y[i]]];
const END = 215;

const matchAll = () => {
  const head = "값이 분기로 들어가기";
  const s: string[] = [];
  for (let i = 0; i < 3; i++) {
    const rows: Row[] = [0, 1, 2].map(k => row(k, k < i ? "cmp" : "box"));
    const rest = [0, 1, 2].filter(k => k > i).map(home);
    for (const p of go(
      [
        [VX, ROW_Y[i]],
        [END, ROW_Y[i]],
      ],
      4
    ))
      s.push(draw(head, rows, [...rest, [NAMES[i], "box", p]], WAIT));
  }
  const done = draw(
    head,
    [0, 1, 2].map(k => row(k, "cmp")),
    [],
    PASS
  );
  return [...s, ...hold(done, 3)];
};

const three = (): Row[] => [0, 1, 2].map(k => row(k, "cmp"));
const empty = (p: Pt): Val => ["Empty", "act", p];

const missing = () => {
  const head = "Empty 추가";
  const at = (p: Pt, l: Lamp, n = "") =>
    draw(head, [...three(), null], [empty(p)], l, n);
  const a: Pt = [VX, ROW_Y[3]];
  const hit: Pt = [END, ROW_Y[3]];
  return [
    ...hold(at(a, PASS), 2),
    ...go([a, hit], 4).map(p => at(p, PASS)),
    at(hit, FAIL, "Empty 분기 누락"),
    ...go([hit, a], 3).map(p => at(p, FAIL, "Empty 분기 누락")),
    at(a, FAIL, "Empty 분기 누락"),
  ];
};

const elseBranch = () => {
  const head = "else 를 둔 when";
  const a: Pt = [VX, ROW_Y[3]];
  const hit: Pt = [END, ROW_Y[3]];
  const rows = (c: string): Row[] => [...three(), ["else", c]];
  return [
    draw(head, rows("box"), [empty(a)], WAIT),
    ...go([a, hit], 4).map(p => draw(head, rows("box"), [empty(p)], WAIT)),
    ...hold(draw(head, rows("cmp"), [], PASS, "누락 못 잡음"), 3),
  ];
};

const addBranch = () => {
  const head = "else 대신 Empty 분기";
  const a: Pt = [VX, ROW_Y[3]];
  const hit: Pt = [END, ROW_Y[3]];
  const rows = (c: string): Row[] => [...three(), ["Empty", c]];
  return [
    draw(head, [...three(), null], [empty(a)], FAIL, "Empty 분기 누락"),
    draw(head, rows("box"), [empty(a)], WAIT),
    ...go([a, hit], 4).map(p => draw(head, rows("box"), [empty(p)], WAIT)),
    ...hold(draw(head, rows("cmp"), [], PASS, "검사 유지"), 3),
  ];
};

export const viz: NetViz = {
  title: "when 은 닫힌 하위 타입을 모두 받았는지 확인합니다",
  label:
    "UiState 값이 when 분기로 들어가고, Empty 를 추가하면 분기가 없어 오류가 나며 else 는 누락을 가리고 분기를 추가하면 통과하는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    return [
      sc(
        "세 하위 타입마다 받아 줄 분기가 있어 컴파일이 통과합니다.",
        matchAll()
      ),
      sc(
        "하위 타입 Empty 를 추가하면 받아 줄 분기가 없어 컴파일 오류가 납니다.",
        missing()
      ),
      sc("Empty 가 else 분기로 흘러 들어갑니다.", elseBranch()),
      sc(
        "else 를 빼고 Empty 분기를 추가하면 검사가 유지된 채 통과합니다.",
        addBranch()
      ),
    ];
  },
};
