import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import {
  both,
  chip,
  clamp01,
  go,
  last,
  node,
  panelBox,
  scene,
  tagBox,
} from "./gsjKit.ts";

const PX = [10, 345];
const PY = 28;
const PW = 325;
const PH = 232;
const CY = 130;
const gx = (i: number) => PX[0] + 45 + i * 75;
const jx = (i: number) => PX[1] + 45 + i * 75;
const IDX: [number, number] = [PX[0] + 108, 205];
const WT: [number, number] = [PX[0] + 212, 205];
const WD: [number, number] = [PX[1] + 212, 205];

type G = {
  n: number;
  tag: number | null;
  chip: [number, number, number] | null;
  idx: boolean;
  wt: boolean;
};
type J = {
  n: number;
  chip: [number, number, number] | null;
  wd: boolean;
  at: boolean;
  ring: number;
  note: boolean;
  cid: number;
};

const g0: G = { n: 0, tag: null, chip: null, idx: false, wt: false };
const j0: J = {
  n: 0,
  chip: null,
  wd: false,
  at: false,
  ring: 0,
  note: false,
  cid: 4,
};

function gitPanel(g: G): string {
  let s = panelBox(PX[0], PY, PW, PH, "git");
  for (let i = 0; i < 3; i++)
    if (g.n > i + 1) s += line(gx(i) + 15, CY, gx(i + 1) - 15, CY);
  s +=
    rect(PX[0] + 20, 190, 100, 30, g.idx ? "cmp" : "box", 6) +
    text(PX[0] + 70, 209, "인덱스", "b sm") +
    rect(PX[0] + 200, 190, 100, 30, g.wt ? "cmp" : "box", 6) +
    text(PX[0] + 260, 209, "작업 트리", "b sm");
  for (let i = 0; i < 4; i++)
    s += node(gx(i), CY, "abcd"[i], "box", 15, clamp01(g.n - i));
  if (g.tag !== null)
    s +=
      arrow(g.tag, 102, g.tag, 114, "wire") +
      tagBox(g.tag, 90, 64, "branch c", "box");
  return s + chip(g.chip);
}

function jjPanel(j: J): string {
  let s = panelBox(PX[1], PY, PW, PH, "jj");
  for (let i = 0; i < 3; i++)
    if (j.n > i + 1) s += line(jx(i) + 15, CY, jx(i + 1) - 15, CY);
  s +=
    rect(PX[1] + 20, 190, 100, 30, "soft", 6) +
    text(PX[1] + 70, 209, "인덱스 없음", "sm mut") +
    rect(PX[1] + 200, 190, 110, 30, j.wd ? "cmp" : "box", 6) +
    text(PX[1] + 260, 209, "작업 디렉터리", "b sm");
  for (let i = 0; i < 3; i++)
    s += node(jx(i), CY, "abc"[i], "box", 15, clamp01(j.n - i));
  s += node(jx(3), CY, "@", j.at ? "act" : "cmp", 15, clamp01(j.n - 3));
  if (j.ring > 0) s += circle(jx(3), CY, j.ring, "soft");
  s +=
    text(jx(3), CY - 50, "commit ID", "sm mut") +
    rect(jx(3) - 18, CY - 44, 36, 18, j.cid > 4 ? "cmp" : "box", 4) +
    text(jx(3), CY - 31, j.cid, "mono sm");
  if (j.note) s += text(PX[1] + PW / 2, 172, "작업 디렉터리 = 커밋", "sm mut");
  return s + chip(j.chip);
}

const legend =
  circle(250, 277, 6, "act") +
  text(262, 281, "파일 변경", "sm mut", "start") +
  rect(350, 267, 24, 14, "cmp", 3) +
  text(380, 279, "변경이 머무는 곳", "sm mut", "start");

const draw = (g: G, j: J) =>
  text(340, 16, "파일 변경이 커밋이 되는 길", "b") +
  gitPanel(g) +
  jjPanel(j) +
  legend;

const fly = <S extends { chip: [number, number, number] | null }>(
  s: S,
  a: [number, number],
  b: [number, number],
  n: number
): S[] =>
  moveAlong([a, b], n, (x, y) => ({
    ...s,
    chip: [x, y, 6] as [number, number, number],
  }));

export const viz: NetViz = {
  title: "git 인덱스와 jj 작업 디렉터리 커밋",
  label:
    "git 에서는 변경이 작업 트리와 인덱스를 거쳐 새 커밋이 되고 브랜치 이름표가 옮겨 가며, jj 에서는 변경이 인덱스 없이 작업 디렉터리 커밋 @ 에 담기고 commit ID 가 바뀌는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const out: Scene[] = [];
    let g = g0;
    let j = j0;
    const push = (caption: string, a: G[], b: J[], ms = 150) => {
      const f = both(a, b, g, j);
      out.push(
        scene(
          caption,
          f.map(([x, y]) => draw(x, y)),
          ms
        )
      );
      [g, j] = last(f);
    };

    push(
      "git 은 브랜치 이름표가 c 커밋에 붙고, jj 는 맨 끝에 작업 디렉터리 커밋 @ 가 붙습니다.",
      [...go(g, 9, t => ({ n: 3 * t })), { ...g, n: 3, tag: gx(2) }],
      [
        ...go(j, 9, t => ({ n: Math.min(4, 4 * t) })),
        { ...j, n: 4, note: true },
      ]
    );

    push(
      "파일을 고치면 git 은 작업 트리에, jj 는 작업 디렉터리에 변경이 생깁니다.",
      go(g, 4, t => ({
        chip: [WT[0], WT[1], 6 * t] as [number, number, number],
        wt: t > 0.5,
      })),
      go(j, 4, t => ({
        chip: [WD[0], WD[1], 6 * t] as [number, number, number],
        wd: t > 0.5,
      }))
    );

    const toIdx = fly(g, WT, IDX, 5);
    const toAt = fly(j, WD, [jx(3) - 10, CY + 11], 5);
    push(
      "git 은 변경이 인덱스로 옮겨 가고, jj 는 명령을 실행할 때 변경이 @ 커밋에 담겨 commit ID 가 바뀝니다.",
      [
        ...toIdx,
        { ...last(toIdx), chip: [IDX[0], IDX[1], 6], idx: true, wt: false },
      ],
      [...toAt, { ...last(toAt), chip: null, wd: false, at: true, cid: 5 }]
    );

    const gFly = fly({ ...g, wt: false }, IDX, [gx(3) - 14, CY + 6], 6);
    const gGrow = go({ ...last(gFly), chip: null, idx: false }, 3, t => ({
      n: 3 + t,
    }));
    const gTag = go({ ...last(gGrow), tag: gx(2) }, 4, t => ({
      tag: lerp(gx(2), gx(3), t),
    }));
    const jGrow = go({ ...j, wd: true }, 3, t => ({
      chip: [WD[0], WD[1], 6 * t] as [number, number, number],
    }));
    const jFly = fly(last(jGrow), WD, [jx(3) - 10, CY + 11], 5);
    const jPulse = go({ ...last(jFly), chip: null, wd: false }, 3, t => ({
      ring: lerp(15, 26, t),
    }));
    push(
      "git 은 인덱스 내용이 새 커밋 d 가 되고 브랜치 이름표가 따라가며, jj 는 다시 고쳐도 @ 에 담겨 commit ID 가 또 바뀝니다.",
      [...gFly, ...gGrow, ...gTag],
      [...jGrow, ...jFly, ...jPulse, { ...last(jPulse), ring: 0, cid: 6 }],
      150
    );
    return out;
  },
};
