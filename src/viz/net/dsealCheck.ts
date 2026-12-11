import {
  arrow,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { badge, glyph, type Kind } from "./dsealKit.ts";

export const SUBTYPES: Kind[] = ["Circle", "Square", "Triangle"];

/** switch 케이스에 없는 직접 하위 타입. */
export const missing = (cases: Kind[]) =>
  SUBTYPES.filter(k => !cases.includes(k));

const LIB = { x: 250, y: 30, w: 400, h: 190 };
const KX = [330, 450, 570];
const KY = 170;
const ROW = [85, 140, 195];
const SX = 350;
const SW = 270;
const SRC = 100;
const STEPS = 120;

type Pt = { k: Kind; x: number; y: number };

function library(kids: Pt[], arrows: number, extra = ""): string {
  let g =
    rect(LIB.x, LIB.y, LIB.w, LIB.h, "panel", 8) +
    text(LIB.x + LIB.w / 2, 50, "shape.dart (같은 라이브러리)", "h") +
    rect(395, 62, 110, 32, "box", 6);
  for (let i = 0; i < arrows; i++)
    g += arrow(KX[i], KY - 12, 440 + i * 10, 97, "wire");
  g += text(450, 83, "sealed Shape", "b");
  for (const c of kids) g += glyph(c.k, c.x, c.y);
  for (let i = 0; i < arrows; i++) g += text(KX[i], KY + 26, SUBTYPES[i], "b");
  return g + extra;
}

/** cases 에서 빠진 하위 타입 칸은 miss 로, 판정 배지는 missing() 으로 그린다. */
function board(o: {
  cases: Kind[];
  placed: boolean[];
  gone: boolean[];
  mv?: Pt;
  verdict?: boolean;
}): string {
  const miss = SUBTYPES.findIndex(k => !o.cases.includes(k));
  let g =
    text(60, 52, "Shape 하위 타입", "h") +
    text(346, 52, "switch", "h", "start") +
    rect(330, 30, 310, 190, "panel", 8);
  SUBTYPES.forEach((_, i) => {
    g += arrow(116, ROW[i], 348, ROW[i], "wire faint");
  });
  SUBTYPES.forEach((k, i) => {
    const c = ROW[i];
    g += rect(
      SX,
      c - 17,
      SW,
      34,
      i === miss ? "off" : o.placed[i] ? "cmp" : "box",
      6
    );
    if (!o.gone[i]) g += glyph(k, SRC, c);
    if (o.placed[i]) g += glyph(k, SX + 18, c);
    g += text(20, c + 4, k, "b", "start");
    g += text(
      SX + 40,
      c + 4,
      i === miss ? "(케이스 없음)" : k,
      i === miss ? "mut" : "b",
      "start"
    );
  });
  if (o.mv) g += glyph(o.mv.k, o.mv.x, o.mv.y);
  if (o.verdict) g += badge(540, 38, missing(o.cases).length === 0);
  return g;
}

const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEPS,
  caption,
});

export const viz: NetViz = {
  title: "sealed 하위 타입 목록과 switch 완전성 검사",
  label:
    "sealed Shape 의 하위 타입 Circle, Square, Triangle 이 같은 라이브러리에 모이고 switch 에 케이스가 빠지면 컴파일 오류가 나는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const scenes: Scene[] = [];

    const s1: string[] = [];
    const done: Pt[] = [];
    SUBTYPES.forEach((k, i) => {
      moveAlong(
        [
          [450, 112],
          [KX[i], KY],
        ],
        4,
        (x, y) => s1.push(library(done.concat({ k, x, y }), i))
      );
      done.push({ k, x: KX[i], y: KY });
    });
    s1.push(library(done, 3));
    scenes.push(
      sc(
        s1,
        "Circle, Square, Triangle 이 같은 라이브러리 안에서 sealed Shape 아래에 차례로 놓입니다."
      )
    );

    const kids = SUBTYPES.map((k, i) => ({ k, x: KX[i], y: KY }));
    const OUT = { w: 70, y: 82, wall: 246 };
    const outside = (x: number, hit: boolean) =>
      library(
        kids,
        3,
        (hit ? rect(OUT.wall, 30, 8, 190, "act", 2) : "") +
          rect(x - OUT.w / 2, OUT.y - 11, OUT.w, 22, "box", 6) +
          text(x, OUT.y + 4, "바깥 클래스", "sm b") +
          (hit ? text(130, 134, "extends·implements 불가", "sm b hot") : "")
      );
    const s2: string[] = [];
    const hitX = OUT.wall - OUT.w / 2;
    moveAlong(
      [
        [60, OUT.y],
        [hitX, OUT.y],
      ],
      5,
      x => s2.push(outside(x, x >= hitX))
    );
    [hitX - 30, hitX - 60, hitX - 90].forEach(x => s2.push(outside(x, true)));
    scenes.push(
      sc(
        s2,
        "라이브러리 바깥의 클래스가 Shape 에 닿는 순간 경계에서 튕겨 나옵니다."
      )
    );

    const s3: string[] = [];
    const all: Kind[] = [...SUBTYPES];
    const placed = [false, false, false];
    const gone = [false, false, false];
    SUBTYPES.forEach((k, i) => {
      moveAlong(
        [
          [SRC, ROW[i]],
          [SX + 18, ROW[i]],
        ],
        5,
        (x, y) =>
          s3.push(
            board({
              cases: all,
              placed: [...placed],
              gone: [...gone],
              mv: { k, x, y },
            })
          )
      );
      placed[i] = true;
      gone[i] = true;
    });
    s3.push(board({ cases: all, placed, gone, verdict: true }));
    scenes.push(
      sc(
        s3,
        "세 하위 타입이 switch 의 같은 이름 케이스로 하나씩 들어가 모든 케이스가 채워집니다."
      )
    );

    const s4: string[] = [];
    const cut: Kind[] = ["Circle", "Square"];
    const i4 = SUBTYPES.indexOf(missing(cut)[0]);
    const p4 = [true, true, false];
    const g4 = [true, true, false];
    s4.push(
      board({
        cases: all,
        placed: [true, true, true],
        gone: [true, true, true],
      })
    );
    const base = { cases: cut, placed: p4, gone: g4, verdict: true };
    s4.push(board(base));
    moveAlong(
      [
        [SRC, ROW[i4]],
        [322, ROW[i4]],
      ],
      4,
      (x, y) => s4.push(board({ ...base, mv: { k: SUBTYPES[i4], x, y } }))
    );
    [296, 322, 300].forEach(x =>
      s4.push(board({ ...base, mv: { k: SUBTYPES[i4], x, y: ROW[i4] } }))
    );
    scenes.push(
      sc(
        s4,
        "Triangle 케이스가 지워지는 순간 오류가 뜨고, Triangle 칩은 들어갈 칸이 없어 튕깁니다."
      )
    );
    return scenes;
  },
};
