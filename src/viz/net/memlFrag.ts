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

export const CELLS = 16;
export type Block = { k: string; s: number; n: number };
/** 예시 힙: 할당 순서 A~E 와 칸 수. */
export const ALLOC: Block[] = [
  { k: "A", s: 0, n: 3 },
  { k: "B", s: 3, n: 2 },
  { k: "C", s: 5, n: 3 },
  { k: "D", s: 8, n: 2 },
  { k: "E", s: 10, n: 3 },
];
export const REQUEST = 4;

/** 블록 사이와 끝의 연속된 빈 구간. */
export function freeRuns(blocks: Block[]): { s: number; n: number }[] {
  const used = Array(CELLS).fill(false);
  for (const b of blocks) for (let i = b.s; i < b.s + b.n; i++) used[i] = true;
  const runs: { s: number; n: number }[] = [];
  for (let i = 0; i < CELLS; i++) {
    if (used[i]) continue;
    const last = runs[runs.length - 1];
    if (last && last.s + last.n === i) last.n++;
    else runs.push({ s: i, n: 1 });
  }
  return runs;
}

const X0 = 52;
const CW = 36;
const ROWY = 118;
const RH = 40;
const cellX = (c: number) => X0 + c * CW;

type Blk = { k: string; s: number; n: number; y?: number; cls?: string };
type Ptr = { s: number; t: string; hot?: boolean };
type St = {
  blocks: Blk[];
  runs?: boolean;
  hit?: { s: number; n: number };
  req?: { x: number; y: number };
  note?: string;
  ptrs?: Ptr[];
};

function block(b: Blk): string {
  const x = cellX(b.s) + 1;
  const w = b.n * CW - 2;
  const y = (b.y ?? ROWY) + 1;
  return (
    rect(x, y, w, RH - 2, b.cls ?? "box", 4) +
    text(x + w / 2, y + 24, b.k, "b" + (b.cls === "act" ? " inv" : ""))
  );
}

function draw(st: St): string {
  let g = text(X0, 24, "힙 16칸 (예시)", "h", "start");
  for (let i = 0; i < CELLS; i++) g += rect(cellX(i), ROWY, CW, RH, "panel", 0);
  if (st.hit) g += rect(cellX(st.hit.s), ROWY, st.hit.n * CW, RH, "cmp", 0);
  for (const b of st.blocks) g += block(b);
  const live = st.blocks.filter(
    b => b.cls !== "off" && b.cls !== "act" && b.y === undefined
  );
  if (st.runs) {
    const runs = freeRuns(live);
    for (const r of runs) {
      g += line(
        cellX(r.s) + 3,
        ROWY + 54,
        cellX(r.s + r.n) - 3,
        ROWY + 54,
        "wire"
      );
      g += text(cellX(r.s) + (r.n * CW) / 2, ROWY + 72, r.n, "b");
    }
    const sum = runs.reduce((a, r) => a + r.n, 0);
    g += text(
      X0 + (CELLS * CW) / 2,
      ROWY + 108,
      st.note ?? "빈 칸 합계 " + sum,
      st.note ? "b hot" : "b"
    );
  }
  for (const p of st.ptrs ?? []) {
    const x = cellX(p.s) + CW / 2;
    g +=
      rect(x - 28, ROWY - 54, 56, 22, "box", 5) + text(x, ROWY - 39, p.t, "sm");
    g += arrow(x, ROWY - 32, x, ROWY - 2, p.hot ? "wire hot" : "wire");
  }
  if (st.req) {
    const w = REQUEST * CW - 2;
    g +=
      rect(st.req.x, st.req.y, w, 30, "act", 6) +
      text(st.req.x + w / 2, st.req.y + 20, REQUEST + "칸", "b inv");
  }
  return g;
}

const B = Object.fromEntries(ALLOC.map(b => [b.k, b])) as Record<string, Block>;
const kept = ALLOC.filter(b => b.k !== "B" && b.k !== "D");

export const viz: NetViz = {
  title: "힙에서 외부 단편화가 생기는 과정",
  label:
    "힙에 블록 A~E 를 할당하고 B 와 D 를 해제하면 빈 칸이 갈라져 4칸 요청이 실패하고, 복사·압축 수집은 살아 있는 블록을 모아 빈 공간을 잇는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const scene = (steps: string[], caption: string) =>
      out.push({ svg: steps[steps.length - 1], steps, stepMs: 70, caption });

    const s1: string[] = [draw({ blocks: [] })];
    ALLOC.forEach((b, i) =>
      tween(3, f => f).forEach((f, j, a) => {
        const done = j === a.length - 1;
        const cur: Blk = done
          ? b
          : { ...b, y: lerp(ROWY - 70, ROWY, f), cls: "act" };
        s1.push(draw({ blocks: [...ALLOC.slice(0, i), cur] }));
      })
    );
    scene(s1, "블록 A, B, C, D, E 가 빈 칸을 차례로 차지합니다.");

    const s2: string[] = [];
    let cur: Blk[] = [...ALLOC];
    for (const k of ["B", "D"]) {
      const dim = cur.map(b => (b.k === k ? { ...b, cls: "off" } : b));
      s2.push(draw({ blocks: dim }), draw({ blocks: dim }));
      cur = cur.filter(b => b.k !== k);
      s2.push(draw({ blocks: cur }));
    }
    s2.push(draw({ blocks: cur, runs: true }));
    scene(
      s2,
      "B 와 D 를 해제하면 빈 칸이 2, 2, 3 으로 갈라지고 합계는 7 칸입니다."
    );

    const after = kept;
    const runs = freeRuns(after);
    const s3: string[] = [];
    const fl = (
      x: number,
      y: number,
      hit?: { s: number; n: number },
      note?: string
    ) => draw({ blocks: after, runs: true, req: { x, y }, hit, note });
    let x = cellX(0);
    const YU = ROWY - 44;
    for (const r of runs) {
      const tx = cellX(r.s);
      tween(3, f => f).forEach(f => s3.push(fl(lerp(x, tx, f), YU)));
      s3.push(fl(tx, YU + 12, r), fl(tx, YU));
      x = tx;
    }
    tween(3, f => f).forEach(f => s3.push(fl(lerp(x, cellX(0), f), YU)));
    s3.push(fl(cellX(0), YU, undefined, REQUEST + "칸 요청 실패"));
    scene(
      s3,
      "4칸을 달라는 요청은 연속된 빈 칸이 3칸뿐이어서 어디에도 들어가지 못합니다."
    );

    const c = B.C;
    const pinned = (s: number, hot: boolean, runsOn = true) =>
      draw({
        blocks: after.map(b => (b.k === "C" ? { ...b, s } : b)),
        runs: runsOn,
        ptrs: [{ s: c.s + 1, t: "포인터", hot }],
      });
    const s4 = [pinned(c.s, false)];
    tween(3, f => f).forEach(f =>
      s4.push(pinned(Math.round(lerp(c.s, B.B.s, f)), f > 0.5))
    );
    s4.push(pinned(B.B.s, true), pinned(B.B.s, true));
    tween(3, f => f).forEach(f =>
      s4.push(pinned(Math.round(lerp(B.B.s, c.s, f)), true))
    );
    s4[s4.length - 1] = pinned(c.s, false);
    scene(
      s4,
      "블록 C 를 옮기자 포인터가 그대로 옛 칸에 남아 빈 칸을 가리킵니다."
    );

    const pos = (cs: number, es: number) => [
      { ...B.A },
      { ...B.C, s: cs },
      { ...B.E, s: es },
    ];
    const withRefs = (bl: Blk[], extra: Partial<St> = {}) =>
      draw({
        blocks: bl,
        ptrs: bl.filter(b => b.k !== "F").map(b => ({ s: b.s + 1, t: "참조" })),
        ...extra,
      });
    const s5 = [withRefs(pos(B.C.s, B.E.s), { runs: true })];
    tween(3, f => f).forEach(f =>
      s5.push(withRefs(pos(Math.round(lerp(5, 3, f)), 10)))
    );
    tween(4, f => f).forEach(f =>
      s5.push(withRefs(pos(3, Math.round(lerp(10, 6, f)))))
    );
    s5.push(withRefs(pos(3, 6), { runs: true }));
    const done = pos(3, 6);
    tween(3, f => f).forEach((f, i, a) => {
      const fb: Blk =
        i === a.length - 1
          ? { k: "F", s: 9, n: REQUEST }
          : {
              k: "F",
              s: 9,
              n: REQUEST,
              y: lerp(ROWY - 70, ROWY, f),
              cls: "act",
            };
      s5.push(withRefs([...done, fb], { runs: true }));
    });
    scene(
      s5,
      "블록 C 와 E 가 왼쪽으로 모이고 참조가 따라가자 4칸 블록 F 가 들어갑니다."
    );
    return out;
  },
};
