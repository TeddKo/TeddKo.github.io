import {
  line,
  moveAlong,
  rect,
  text,
  circle,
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
} from "./gsjKit.ts";

/** 예시: b 만 새 기준과 같은 곳을 고쳐 충돌하고, c 와 d 는 다른 파일만 고친다. */
export const GIT_STOPS = [true, false, false];
/** jj 는 b 의 충돌을 c 와 d 가 물려받아 셋 모두 충돌로 표시된다. */
export const JJ_CONFLICTS = [true, true, true];
export const MOVED = ["b", "c", "d"];
const GIT_NEW = ["b'", "c'", "d'"];

const PX = [10, 345];
const PY = 28;
const PW = 325;
const PH = 232;
const Y0 = 100;
const Y1 = 185;
const BX = 95;
const cx = (px: number, i: number) => px + 155 + i * 60;

type C = [number, number, number] | null;
type T = {
  n: number;
  mv: number[];
  off: boolean[];
  st: number[];
  chip: C;
  rc: C;
  note: string;
  inh: boolean;
};

const t0: T = {
  n: 0,
  mv: [0, 0, 0],
  off: [false, false, false],
  st: [0, 0, 0],
  chip: null,
  rc: null,
  note: "",
  inh: false,
};

const set = <V>(a: V[], i: number, v: V) => a.map((x, k) => (k === i ? v : x));

function panel(px: number, t: T, title: string, names: string[]): string {
  let s = panelBox(px, PY, PW, PH, title);
  s +=
    text(px + 14, Y0 + 4, "원래", "sm mut", "start") +
    text(px + 14, Y1 + 4, "옮긴 뒤", "sm mut", "start");
  for (let i = 0; i < 3; i++) {
    if (t.n > i + 2)
      s += line(
        cx(px, i) - 46,
        Y0,
        cx(px, i) - 14,
        Y0,
        t.off[i] ? "wire dash faint" : "wire"
      );
    if (t.mv[i] >= 1)
      s += line(
        i === 0 ? px + BX + 17 : cx(px, i - 1) + 14,
        Y1,
        cx(px, i) - 14,
        Y1
      );
  }
  s += node(px + BX, Y0, "a", "box", 15, clamp01(t.n));
  s += node(px + BX, Y1, "main", "box", 17, clamp01(t.n - 4));
  for (let i = 0; i < 3; i++) {
    const k = clamp01(t.n - 1 - i);
    if (t.off[i])
      s +=
        circle(cx(px, i), Y0, 14, "off") +
        text(cx(px, i), Y0 + 4, MOVED[i], "b mut");
    else s += node(cx(px, i), Y0, MOVED[i], "box", 14, k);
    s += node(
      cx(px, i),
      Y1,
      names[i],
      t.st[i] ? "bluebox" : "box",
      14,
      t.mv[i]
    );
  }
  if (t.inh) s += text(cx(px, 1) + 30, Y1 + 36, "물려받은 충돌", "sm mut");
  if (t.note) s += text(px + PW / 2, 246, t.note, "b sm hot");
  return s + chip(t.chip) + chip(t.rc, "cmp");
}

const legend =
  rect(130, 270, 24, 14, "bluebox", 3) +
  text(160, 281, "충돌 커밋", "sm mut", "start") +
  circle(290, 277, 6, "act") +
  text(302, 281, "옮겨 가는 커밋", "sm mut", "start") +
  circle(440, 277, 6, "cmp") +
  text(452, 281, "충돌 해결", "sm mut", "start");

const draw = (g: T, j: T) =>
  text(340, 16, "main 위로 b, c, d 를 rebase", "b") +
  panel(PX[0], g, "git", GIT_NEW) +
  panel(PX[1], j, "jj", MOVED) +
  legend;

/** 커밋 i 가 옛 자리에서 새 자리로 날아가고, 도착하면 새 커밋이 자란다. 충돌이면 파랗게 채운다. */
function move(px: number, s: T, i: number, conflict: boolean): T[] {
  const fly = moveAlong(
    [
      [cx(px, i), Y0 + 22],
      [cx(px, i), Y1 - 24],
    ],
    4,
    (x, y) => ({
      ...s,
      off: set(s.off, i, true),
      chip: [x, y, 6] as C,
    })
  );
  const grow = go({ ...last(fly), chip: null }, 2, k => ({
    mv: set(s.mv, i, k),
    st: set(s.st, i, conflict && k >= 1 ? 1 : 0),
  }));
  return [...fly, ...grow];
}

export const viz: NetViz = {
  title: "충돌을 만난 rebase: git 은 멈추고 jj 는 커밋에 기록",
  label:
    "main 위로 b, c, d 를 rebase 할 때 b 만 충돌하면 git 은 b' 에서 멈춰 풀고 c', d' 는 그대로 적용되며, jj 는 충돌을 커밋에 기록한 채 끝까지 옮기고 c 와 d 는 b 의 충돌을 물려받았다가 b 를 풀면 함께 풀리는 과정",
  W: 680,
  H: 296,
  scenes(): Scene[] {
    const out: Scene[] = [];
    let g = t0;
    let j = t0;
    const push = (caption: string, a: T[], b: T[]) => {
      const f = both(a, b, g, j);
      out.push(
        scene(
          caption,
          f.map(([x, y]) => draw(x, y)),
          150
        )
      );
      [g, j] = last(f);
    };
    push(
      "a 위의 b, c, d 를 main 위로 옮기는 rebase 를 시작합니다.",
      go(g, 6, k => ({ n: 5 * k })),
      go(j, 6, k => ({ n: 5 * k }))
    );

    const gb = move(PX[0], g, 0, true);
    const jb = move(PX[1], j, 0, true);
    const jc = move(PX[1], last(jb), 1, true);
    const jd = move(PX[1], last(jc), 2, true);
    push(
      "git 은 b' 에서 충돌이 나자 rebase 가 멈추고, jj 는 충돌을 커밋에 기록한 채 끝까지 옮깁니다.",
      [...gb, { ...last(gb), note: "rebase 중단" }],
      [...jb, ...jc, ...jd, { ...last(jd), inh: true, note: "끝까지 rebase" }]
    );

    const gRes = go({ ...g, note: "" }, 3, k => ({
      st: set(g.st, 0, k < 0.6 ? 1 : 0),
    }));
    const gc = move(PX[0], last(gRes), 1, false);
    const gd = move(PX[0], last(gc), 2, false);
    const y = Y1 - 24;
    const prop = moveAlong(
      [
        [cx(PX[1], 0), y],
        [cx(PX[1], 1), y],
        [cx(PX[1], 2), y],
      ],
      8,
      (x, yy) => ({
        ...j,
        note: "",
        st: [0, x >= cx(PX[1], 1) - 4 ? 0 : 1, x >= cx(PX[1], 2) - 4 ? 0 : 1],
        inh: x < cx(PX[1], 2) - 4,
        rc: [x, yy, 6] as C,
      })
    );
    push(
      "git 은 b' 를 풀면 c' 와 d' 가 그대로 적용되고, jj 는 b 를 풀면 물려받은 c 와 d 의 충돌도 풀립니다.",
      [...gRes, ...gc, ...gd],
      [
        { ...j, note: "" },
        ...prop,
        { ...last(prop), rc: null, st: [0, 0, 0], inh: false },
      ]
    );
    return out;
  },
};
