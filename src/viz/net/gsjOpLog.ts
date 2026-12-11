import { lerp, rect, text, circle, type NetViz, type Scene } from "./svg.ts";
import { both, clamp01, go, last, panelBox, scene, tagBox } from "./gsjKit.ts";

export const REFS = ["a", "b", "c"];
export const OPS_BEFORE = 2;
export const REBASE_MOVES = REFS.length;

const PX = [10, 345];
const PY = 28;
const PW = 325;
const PH = 232;
const ROW = [96, 122, 148];
const OLD = 52;
const NEW = 148;
const colX = (px: number, i: number) => px + 192 + i * 22;

type P = {
  pins: number[];
  hl: number;
  cmd: string | null;
  cols: number;
  ext: number;
};

const p0: P = { pins: [0, 0, 0], hl: -1, cmd: null, cols: 0, ext: 0 };

function base(px: number, p: P, title: string, note: string): string {
  let s = panelBox(px, PY, PW, PH, title);
  s +=
    text(px + 22, 72, "ref 위치", "sm mut", "start") +
    text(px + 192, 72, "기록", "sm mut", "start");
  REFS.forEach((r, i) => {
    const y = ROW[i];
    if (p.hl === i) s += rect(px + 12, y - 12, 156, 24, "cmp", 5);
    s +=
      text(px + 24, y + 4, r, "b") +
      circle(px + OLD, y, 3, "off") +
      circle(px + NEW, y, 3, "off") +
      circle(px + lerp(OLD, NEW, p.pins[i]), y, 7, "act");
  });
  s += text(px + 252, 188, note, "sm mut");
  if (p.cmd) s += tagBox(px + PW / 2, 224, 200, p.cmd, "cmp");
  return s;
}

function gitPanel(p: P): string {
  let s = base(PX[0], p, "git reflog", "ref 마다 따로");
  REFS.forEach((_, i) => {
    for (let c = 0; c < 5; c++) {
      const k = clamp01(p.cols + (i === 0 ? p.ext : 0) - c);
      if (k > 0.02)
        s += rect(colX(PX[0], c), ROW[i] - 8 * k, 18, 16 * k, "box", 3);
    }
  });
  return s;
}

function jjPanel(p: P): string {
  let s = base(PX[1], p, "jj operation log", "operation 하나로");
  for (let c = 0; c < 5; c++) {
    const k = clamp01(p.cols + p.ext - c);
    const cur = c === 2 && p.hl === 9;
    if (k > 0.02)
      s += rect(
        colX(PX[1], c),
        84 + 32 * (1 - k),
        18,
        76 * k,
        cur ? "cmp" : "box",
        3
      );
  }
  return s;
}

const draw = (g: P, j: P) =>
  text(340, 16, "ref 세 개가 한 번에 움직일 때의 기록", "b") +
  gitPanel(g) +
  jjPanel(j);

export const viz: NetViz = {
  title: "reflog 와 operation log 로 되돌리기",
  label:
    "rebase 로 ref a, b, c 가 함께 움직이면 reflog 는 ref 마다 기록이 생기고 operation log 는 하나가 생기며, git reset 은 ref 하나만 되돌리고 jj undo 와 redo 는 세 ref 를 함께 되돌리고 다시 적용하는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const out: Scene[] = [];
    let g = p0;
    let j = p0;
    const push = (caption: string, a: P[], b: P[]) => {
      const f = both(a, b, g, j);
      out.push(
        scene(
          caption,
          f.map(([x, y]) => draw(x, y)),
          170
        )
      );
      [g, j] = last(f);
    };
    push(
      "reflog 는 ref 마다 따로 쌓이고, operation log 는 하나로 쌓입니다.",
      go(g, 4, t => ({ cols: 2 * t })),
      go(j, 4, t => ({ cols: 2 * t }))
    );
    const slide = (s: P, cmd: string) =>
      go({ ...s, cmd }, 7, t => ({ pins: [t, t, t] }));
    const gs = slide(g, "git rebase --update-refs");
    const js = slide(j, "jj rebase");
    push(
      "rebase 가 ref a, b, c 를 함께 옮기면 왼쪽은 ref 마다 기록이 하나씩, 오른쪽은 기록이 하나 생깁니다.",
      [...gs, ...go(last(gs), 3, t => ({ cols: 2 + t }))],
      [...js, ...go(last(js), 3, t => ({ cols: 2 + t }))]
    );
    const ga = go({ ...g, cmd: "git reset --hard", hl: 0 }, 7, t => ({
      pins: [1 - t, 1, 1],
      ext: t,
    }));
    const ja = go({ ...j, cmd: "jj undo", hl: 9 }, 7, t => ({
      pins: [1 - t, 1 - t, 1 - t],
      ext: t,
    }));
    push(
      "git reset --hard 는 ref a 하나만 되돌리고, jj undo 는 세 ref 를 함께 되돌립니다.",
      ga,
      ja
    );
    push(
      "jj redo 는 되돌린 세 ref 를 다시 앞으로 옮깁니다.",
      [{ ...g, cmd: null, hl: -1 }],
      go({ ...j, cmd: "jj redo", hl: -1 }, 7, t => ({
        pins: [t, t, t],
        ext: 1 + t,
      }))
    );
    return out;
  },
};
