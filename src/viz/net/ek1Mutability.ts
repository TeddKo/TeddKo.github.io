import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, frames, play } from "./ek1Kit.ts";

export type Cell = {
  kw: "val" | "var";
  type: "List" | "MutableList";
  reassign: boolean;
  mutate: boolean;
};

/** val 은 재할당을, 읽기 전용 List 는 내용 변경 메서드를 막는다. */
export const CELLS: Cell[] = (["val", "var"] as const).flatMap(kw =>
  (["List", "MutableList"] as const).map(type => ({
    kw,
    type,
    reassign: kw === "var",
    mutate: type === "MutableList",
  }))
);

export const changePaths = (c: Cell) => +c.reassign + +c.mutate;

const CW = 330;
const CH = 118;
const pos = (i: number) =>
  [10 + (i % 2) * 340, 24 + Math.floor(i / 2) * 128] as const;

type St = {
  grow: number;
  swing: number;
  add: number;
  pips: number;
  chip: { x: number; y: number; label: string; blocked: boolean } | null;
  mv: { slot: 1 | 2; t: number } | null;
  best: boolean;
  dim: boolean;
};
const BASE: St = {
  grow: 1,
  swing: 0,
  add: 0,
  pips: 0,
  chip: null,
  mv: null,
  best: false,
  dim: false,
};

function cell(c: Cell, i: number, s: St): string {
  const [x0, y0] = pos(i);
  let g = rect(x0, y0, CW, CH, s.best ? "cmp" : s.dim ? "soft" : "panel", 8);
  g +=
    rect(x0 + 95, y0 + 46, 64, 30, "box", 5) +
    text(x0 + 127, y0 + 66, c.kw + " x", "mono sm b");
  const ay = lerp(y0 + 30, y0 + 94, s.swing);
  if (s.grow > 0)
    g += arrow(
      x0 + 159,
      y0 + 61,
      lerp(x0 + 159, x0 + 211, s.grow),
      lerp(y0 + 61, ay, s.grow),
      "wire hot"
    );
  if (s.grow >= 1) {
    const gone = s.swing > 0.6;
    g +=
      rect(x0 + 215, y0 + 16, 50, 28, gone ? "off" : "box", 5) +
      text(x0 + 240, y0 + 34, "9", gone ? "mono sm mut" : "mono sm b");
    if (s.add > 0) g += rect(x0 + 265, y0 + 16, 50 * s.add, 28, "cmp", 5);
    if (s.add > 0.6) g += text(x0 + 290, y0 + 34, "4", "mono sm b hot");
  }
  if (s.swing > 0.3)
    g +=
      rect(x0 + 215, y0 + 80, 50, 28, "box", 5) +
      text(x0 + 240, y0 + 98, "7", "mono sm b");
  if (s.pips >= 1)
    g +=
      rect(x0 + 12, y0 + 84, 12, 12, c.reassign ? "act" : "off", 3) +
      text(x0 + 30, y0 + 94, "재할당", "sm mut", "start");
  if (s.pips >= 2)
    g +=
      rect(x0 + 12, y0 + 100, 12, 12, c.mutate ? "act" : "off", 3) +
      text(x0 + 30, y0 + 110, "add", "sm mut", "start");
  if (s.mv) {
    const on = s.mv.slot === 1 ? c.reassign : c.mutate;
    g += rect(
      lerp(x0 + 95, x0 + 12, s.mv.t),
      lerp(
        y0 + 55,
        y0 + (s.mv.slot === 1 ? 84 : 100),
        s.mv.slot === 1 ? s.mv.t : Math.min(1, s.mv.t * 2)
      ),
      12,
      12,
      on ? "act" : "off",
      3
    );
  }
  if (s.pips >= 1)
    g += text(
      x0 + 127,
      y0 + 106,
      "경로 " + (+(s.pips >= 1 && c.reassign) + +(s.pips >= 2 && c.mutate)),
      s.best ? "b hot" : "b"
    );
  if (s.chip)
    g += chip(
      s.chip.x,
      s.chip.y,
      56,
      s.chip.label,
      s.chip.blocked ? "off" : "box",
      s.chip.blocked ? "sm mut" : "sm b"
    );
  return g;
}

const frame = (f: (c: Cell, x0: number, y0: number) => Partial<St>) =>
  text(175, 14, "List<Int>", "h mono") +
  text(515, 14, "MutableList<Int>", "h mono") +
  CELLS.map((c, i) => {
    const [x0, y0] = pos(i);
    return cell(c, i, { ...BASE, ...f(c, x0, y0) });
  }).join("");

const ch = (x: number, y: number, label: string, blocked = false) => ({
  x,
  y,
  label,
  blocked,
});

export const viz: NetViz = {
  title: "val/var 와 List/MutableList 에 변경을 시도하면",
  label:
    "val 과 var, List 와 MutableList 네 조합에서 재할당 칩과 add 칩이 날아가 튕기거나 통과하는 애니메이션. 변경 경로는 0, 1, 1, 2개",
  W: 680,
  H: 276,
  scenes(): Scene[] {
    return [
      play(
        frames(4, t => frame(() => ({ grow: t }))),
        "네 변수 모두 원소 9 하나짜리 리스트를 가리킵니다."
      ),
      play(
        [
          ...frames(3, t =>
            frame((_, x0, y0) => ({
              chip: ch(lerp(x0 + 36, x0 + 66, t), y0 + 60, "재할당"),
            }))
          ),
          ...frames(4, t =>
            frame((c, x0, y0) =>
              c.reassign
                ? { swing: t }
                : {
                    chip: ch(
                      lerp(x0 + 66, x0 + 36, t),
                      y0 + 60,
                      "재할당",
                      true
                    ),
                  }
            )
          ),
        ],
        "재할당은 val 에서 튕겨 나오고 var 에서는 참조가 새 리스트로 옮겨 갑니다."
      ),
      play(
        [
          ...frames(5, t =>
            frame((_, x0, y0) => ({
              chip: ch(lerp(x0 + 36, x0 + 185, t), y0 + 30, "add(4)"),
            }))
          ),
          ...frames(4, t =>
            frame((c, x0, y0) =>
              c.mutate
                ? { add: t }
                : {
                    chip: ch(
                      lerp(x0 + 185, x0 + 36, t),
                      y0 + 30,
                      "add(4)",
                      true
                    ),
                  }
            )
          ),
        ],
        "처음 상태에서 add 를 시도하면 읽기 전용 List 는 튕겨 내고 MutableList 는 원소가 늘어납니다."
      ),
      play(
        [
          ...frames(2, t => frame(() => ({ mv: { slot: 1, t } }))),
          frame(() => ({ pips: 1 })),
          ...frames(2, t => frame(() => ({ pips: 1, mv: { slot: 2, t } }))),
          frame(() => ({ pips: 2 })),
        ],
        "허용된 변경 경로는 val + List 0개, val + MutableList 1개, var + List 1개, var + MutableList 2개입니다."
      ),
      play(
        frames(5, t =>
          frame(c =>
            c === CELLS[2]
              ? { swing: t, pips: 3, best: true }
              : { pips: 3, dim: true }
          )
        ),
        "var + List 칸만 남고 화살표가 새 리스트 7 로 옮겨 갑니다."
      ),
    ];
  },
};
