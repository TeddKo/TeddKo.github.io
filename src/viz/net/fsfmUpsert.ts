import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { at, scene, type Pt } from "./fsfmKit.ts";

const COLS = [
  { x: 60, w: 130, name: "id", tag: "기본 키" },
  { x: 190, w: 130, name: "repoId", tag: "unique" },
  { x: 320, w: 130, name: "createdAt", tag: "" },
];
const R1 = 70;
const R2 = 100;
const START: Pt = [555, 200];
const SLOT: Pt = [255, 140];
const ID_FROM: Pt = [125, 150];
const ID_TO: Pt = [125, 122];

type St = {
  col?: number;
  cells2?: number;
  clash?: boolean;
  target?: string;
  chip?: Pt;
  label?: string;
  hit1?: boolean;
  dot?: Pt;
};

const cell = (c: number, y: number, label: string, cls: string, inv = false) =>
  rect(COLS[c].x, y, COLS[c].w, 24, cls, 4) +
  text(COLS[c].x + COLS[c].w / 2, y + 16, label, inv ? "sm b inv" : "sm");

function draw(s: St): string {
  let g = "";
  COLS.forEach((c, i) => {
    g +=
      rect(c.x, 40, c.w, 24, s.col === i ? "cmp" : "panel", 4) +
      text(c.x + c.w / 2, 56, c.name, "b sm");
    if (c.tag) g += text(c.x + c.w / 2, 34, c.tag, "sm mut");
  });
  const cls = (c: number) => (s.col === c ? "cmp" : "box");
  const clashCls = s.clash ? "act" : cls(1);
  const row1 = (c: number) => (s.hit1 ? "cmp" : cls(c));
  g +=
    cell(0, R1, "1", row1(0)) +
    cell(1, R1, "7", s.clash ? "act" : row1(1), !!s.clash) +
    cell(2, R1, "t1", row1(2));
  const n = s.cells2 ?? 0;
  g += COLS.map((c, i) =>
    i >= n ? rect(c.x, R2, c.w, 24, "soft", 4) : ""
  ).join("");
  if (n > 0) g += cell(0, R2, "2", cls(0));
  if (n > 1) g += cell(1, R2, "7", clashCls, !!s.clash);
  if (n > 2) g += cell(2, R2, "t2", cls(2));
  g +=
    rect(480, 40, 190, 56, "panel", 8) +
    text(575, 60, "onConflict: DoUpdate", "b sm");
  g += text(575, 82, s.target ?? "target 미지정", "sm hot b");
  if (s.label) g += text(255, 182, s.label, "sm hot b");
  if (s.dot) g += text(125, 166, "autoIncrement", "sm mut");
  if (s.chip)
    g +=
      rect(s.chip[0] - 40, s.chip[1] - 11, 80, 22, "act", 11) +
      text(s.chip[0], s.chip[1] + 4, "repoId 7", "sm b inv");
  if (s.dot) g += circle(s.dot[0], s.dot[1], 5, "act");
  return g;
}

const IN: Pt[] = [START, [255, 200], SLOT];
const HIT: Pt[] = [START, [255, 200], [255, 107]];

export const viz: NetViz = {
  title: "같은 repoId 를 다시 넣으면 (예시 값)",
  label:
    "target 없는 DoUpdate 는 기본 키 id 를 충돌 대상으로 삼아 같은 repoId 가 UNIQUE 오류로 튕기고 target 을 repoId 로 주면 기존 행이 갱신되는 과정",
  W: 680,
  H: 232,
  scenes(): Scene[] {
    const s1 = tween(9, t => draw({ chip: at(IN, t) }));
    const hold = { chip: SLOT, col: 0 };
    const s2 = [
      ...tween(6, t => draw({ ...hold, dot: at([ID_FROM, ID_TO], t) })),
      draw({ ...hold, cells2: 1 }),
      draw({ ...hold, cells2: 2 }),
      ...Array.from({ length: 4 }, (_, i) =>
        draw({
          ...hold,
          cells2: 3,
          col: i % 2 ? 0 : undefined,
          label: "id 2 는 새 값, 충돌 없음",
        })
      ),
    ];
    const s3 = [
      draw({ chip: SLOT, cells2: 3, col: 1 }),
      ...Array(3)
        .fill(0)
        .map((_, i) =>
          draw({
            chip: SLOT,
            cells2: 3,
            col: 1,
            clash: i % 2 === 0,
            label: "UNIQUE 제약 오류",
          })
        ),
      ...tween(6, t =>
        draw({
          chip: at([SLOT, [255, 200], START], t),
          label: "UNIQUE 제약 오류",
        })
      ),
    ];
    const tg = "target: repoId";
    const s4 = [
      ...tween(7, t => draw({ col: 1, target: tg, chip: at(HIT, t) })),
      ...[true, false, true, false, true].map(h =>
        draw({
          col: 1,
          target: tg,
          hit1: h,
          chip: [255, 107],
          label: "기존 행 갱신",
        })
      ),
    ];
    return [
      scene(
        "repoId 7 이 이미 있는 표에 같은 repoId 7 이 한 번 더 들어옵니다.",
        s1,
        100
      ),
      scene("새 행의 id 는 겹치지 않아 삽입이 진행됩니다.", s2, 150),
      scene("삽입이 repoId 의 unique 제약에 걸려 오류로 끝납니다.", s3, 120),
      scene(
        "target 을 repoId 로 지정하면 같은 repoId 7 이 충돌 대상으로 잡혀 기존 행이 갱신됩니다.",
        s4,
        130
      ),
    ];
  },
};
