import {
  arrow,
  line,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { stackFrames, type Frame } from "../memory/stackFrames.ts";

const M = stackFrames();
/** 팩토리얼. 프레임이 반환하는 값. */
export const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));

const CX = 240;
const CW = 170;
const VX = CX + CW + 16;
const VW = 36;
const TOP = 44;
const SLIDE = 4;
const FROM = CX + CW + 70;

type Item = {
  x: number;
  y: number;
  w: number;
  cls: string;
  l: string;
  r?: string;
};
type Lay = { pitch: number; fh: number };
const L1: Lay = { pitch: 54, fh: 42 };
const L2: Lay = { pitch: 30, fh: 26 };
const slotY = (lay: Lay, i: number) => TOP + i * lay.pitch;

function item(lay: Lay, i: Item): string {
  const hot = i.cls === "act";
  const ty = i.y + lay.fh * 0.65;
  const tc = hot ? " inv" : "";
  return (
    rect(i.x, i.y, i.w, lay.fh, i.cls, 6) +
    (i.r === undefined
      ? text(i.x + i.w / 2, ty, i.l, "b mono" + tc)
      : text(i.x + 10, ty, i.l, "b mono" + tc, "start") +
        text(i.x + i.w - 10, ty, i.r, "mono" + tc, "end"))
  );
}

const label = (f: Frame) =>
  f.n !== undefined ? "n=" + f.n : "r=" + (f.r ?? "?");

/** 스택 프레임들. 맨 위 프레임이 강조되고 SP 가 그 줄을 가리킨다. */
function frames(lay: Lay, stack: Frame[], hl = true): string {
  let g = "";
  stack.forEach((f, i) => {
    const top = hl && i === stack.length - 1;
    g += item(lay, {
      x: CX,
      y: slotY(lay, i),
      w: CW,
      cls: top ? "cmp" : "box",
      l: f.name,
      r: label(f),
    });
  });
  return g;
}

function sp(lay: Lay, n: number): string {
  const y = slotY(lay, n - 1) + lay.fh / 2;
  return (
    text(CX - 46, y + 4, "SP", "b hot", "end") +
    arrow(CX - 40, y, CX - 4, y, "wire hot")
  );
}

const frame = (head: string, body: string, H: number) =>
  text(CX + CW / 2, 22, head, "sm mut") +
  body +
  text(CX + CW / 2, H - 8, "낮은 주소", "sm mut");

const H2 = 308;

/** 맨 위 프레임이 값 칩이 되어 오른쪽으로 빠지고, 위로 올라가 호출한 프레임에 닿는다. */
function pop(
  before: Frame[],
  after: Frame[],
  v: number,
  last: boolean
): string[] {
  const n = before.length;
  const base = (extra: string, spN = after.length) =>
    frame("높은 주소", frames(L1, after) + sp(L1, spN) + extra, H2);
  const chip = (x: number, y: number, w: number) =>
    item(L1, { x, y, w, cls: "act", l: String(v) });
  const out: string[] = [];
  const y0 = slotY(L1, n - 1);
  tween(3, f => f).forEach(f =>
    out.push(base(chip(lerp(CX, VX, f), y0, lerp(CW, VW, f))))
  );
  tween(3, f => f).forEach(f =>
    out.push(base(chip(VX, lerp(y0, slotY(L1, n - 2), f), VW)))
  );
  if (!last) {
    out.push(base(chip(VX, slotY(L1, n - 2), VW)));
    return out;
  }
  const done = M[10].stack;
  out.push(base(chip(VX, slotY(L1, n - 2), VW)));
  out.push(frame("높은 주소", frames(L1, done) + sp(L1, done.length), H2));
  return out;
}

export const viz: NetViz = {
  title: "재귀 호출과 스택 프레임",
  label:
    "main 이 fact(3) 을 호출하면 fact(3), fact(2), fact(1) 프레임이 쌓이고 값이 안쪽부터 반환되며 프레임이 제거되고, 종료 조건 없는 재귀는 스택 한도를 넘는 과정",
  W: 680,
  H: H2,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const scene = (steps: string[], caption: string) =>
      out.push({ svg: steps[steps.length - 1], steps, stepMs: 70, caption });

    const s1 = [frame("높은 주소", frames(L1, M[0].stack) + sp(L1, 1), H2)];
    const chain = [M[0].stack, M[2].stack, M[4].stack, M[6].stack];
    for (let k = 1; k < chain.length; k++) {
      const st = chain[k];
      const cur = st[st.length - 1];
      tween(SLIDE, f => f).forEach((f, i, a) => {
        const done = i === a.length - 1;
        const rest = done ? st : chain[k - 1];
        const mv = done
          ? ""
          : item(L1, {
              x: lerp(FROM, CX, f),
              y: slotY(L1, k),
              w: CW,
              cls: "act",
              l: cur.name,
              r: label(cur),
            });
        s1.push(
          frame(
            "높은 주소",
            frames(L1, rest, done) + sp(L1, rest.length) + mv,
            H2
          )
        );
      });
    }
    scene(
      s1,
      "main 이 fact(3) 을 호출하면 fact(3), fact(2), fact(1) 프레임이 차례로 쌓입니다."
    );

    scene(
      pop(M[6].stack, M[7].stack, fact(1), false),
      "fact(1) 은 1 을 반환하고 프레임이 제거됩니다."
    );
    scene(
      pop(M[7].stack, M[8].stack, fact(2), false),
      "fact(2) 는 2 × 1 = 2 를 반환하고 제거됩니다."
    );
    scene(
      pop(M[8].stack, M[9].stack, fact(3), true),
      "fact(3) 은 3 × 2 = 6 을 반환하고 main 의 r 이 6 이 됩니다."
    );

    const slotsMax = 7;
    const limitY = slotY(L2, slotsMax) - 2;
    const names = [
      "main",
      ...Array.from({ length: 7 }, (_, i) => "depth(" + (i + 1) + ")"),
    ];
    const lim =
      line(CX - 8, limitY, CX + CW + 8, limitY, "wire hot dash") +
      text(VX, limitY - 4, "스택 한도", "sm hot b", "start");
    const piled = (n: number, extra = "", spN = n, hl = true) => {
      let g = "";
      for (let i = 0; i < n; i++)
        g += item(L2, {
          x: CX,
          y: slotY(L2, i),
          w: CW,
          cls: hl && i === n - 1 ? "cmp" : "box",
          l: names[i],
        });
      return frame("높은 주소", g + sp(L2, spN) + lim + extra, H2);
    };
    const s5 = [piled(1)];
    for (let k = 1; k < slotsMax; k++)
      tween(3, f => f).forEach((f, i, a) => {
        const done = i === a.length - 1;
        const mv = done
          ? ""
          : item(L2, {
              x: lerp(FROM, CX, f),
              y: slotY(L2, k),
              w: CW,
              cls: "act",
              l: names[k],
            });
        s5.push(piled(done ? k + 1 : k, mv, done ? k + 1 : k, done));
      });
    const over = (x: number, msg = "") =>
      piled(
        slotsMax,
        item(L2, {
          x,
          y: slotY(L2, slotsMax),
          w: CW,
          cls: "act",
          l: names[slotsMax],
        }) + msg
      );
    tween(3, f => f).forEach(f =>
      s5.push(
        piled(
          slotsMax,
          item(L2, {
            x: lerp(FROM, CX, f),
            y: slotY(L2, slotsMax),
            w: CW,
            cls: "act",
            l: names[slotsMax],
          })
        )
      )
    );
    for (const dx of [6, -6, 4, -4, 0]) s5.push(over(CX + dx));
    s5.push(
      over(
        CX,
        text(
          VX,
          slotY(L2, slotsMax) + 17,
          "StackOverflowError",
          "b hot",
          "start"
        )
      )
    );
    scene(s5, "종료 조건 없는 재귀는 프레임이 계속 쌓여 스택 한도를 넘습니다.");
    return out;
  },
};
