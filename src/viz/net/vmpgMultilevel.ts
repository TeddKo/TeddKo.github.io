import {
  lerp,
  line,
  moveAlong,
  rect,
  text,
  circle,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { hold } from "./vmpgKit.ts";

export const BITS = [9, 9, 9, 9, 12];
export const ENTRIES = 512;
export const ENTRY_BYTES = 8;
export const TABLE_BYTES = ENTRIES * ENTRY_BYTES;
export const WALK = [1, 3, 0, 2];
export const SPARSE = [2, 4];

const CW = [70, 70, 70, 70, 96];
const TX = [20, 150, 280, 410];
const TY = 100;
const ROW0 = 126;
const ROW = 17;

const cx = (i: number, gap: number) =>
  20 + CW.slice(0, i).reduce((a, b) => a + b, 0) + gap * i + CW[i] / 2;
const rowY = (r: number) => ROW0 + r * ROW + 7;

type St = {
  gap: number;
  cell: number;
  hit: number;
  sel: number[];
  dot: [number, number] | null;
  reads: number | null;
  mode: "live" | "sparse" | "dim";
  frame: boolean;
  tlb: boolean;
  lines: number;
};

function draw(s: Partial<St>): string {
  const st: St = {
    gap: 8,
    cell: -1,
    hit: 0,
    sel: [],
    dot: null,
    reads: null,
    mode: "live",
    frame: false,
    tlb: false,
    lines: 4,
    ...s,
  };
  let g = "";
  for (let i = 0; i < 5; i++) {
    const x = cx(i, st.gap);
    if (i < st.lines && st.mode !== "dim" && !(st.mode === "sparse" && i > 1))
      g += line(x, 62, TX[i] + 50, TY, "wire faint");
  }
  for (let i = 0; i < 5; i++) {
    const x = cx(i, st.gap);
    g +=
      rect(
        x - CW[i] / 2,
        34,
        CW[i],
        28,
        st.cell === i || (st.cell === -2 && i < 4) ? "cmp" : "box",
        4
      ) +
      text(x, 53, BITS[i], "mono sm b") +
      text(x, 28, i < 4 ? "인덱스 " + (i + 1) : "오프셋", "sm mut");
  }
  g += text(cx(4, st.gap) + CW[4] / 2 + 12, 53, "48비트", "b mut", "start");
  for (let t = 0; t < 4; t++) {
    const absent = st.mode === "sparse" && t > 1;
    if (st.mode === "dim") {
      g += rect(TX[t], TY, 100, 115, "soft", 8);
      continue;
    }
    if (absent) {
      g +=
        rect(TX[t], TY, 100, 115, "soft", 8) +
        text(TX[t] + 50, TY + 62, "없음", "mut");
      continue;
    }
    g +=
      rect(TX[t], TY, 100, 115, "panel", 8) +
      text(TX[t] + 50, TY + 15, t + 1 + "단계", "h");
    for (let r = 0; r < 5; r++) {
      const on = st.sel[t] === r && t < st.hit;
      const empty = st.mode === "sparse" && t === 1 && r === SPARSE[1];
      g += rect(
        TX[t] + 10,
        ROW0 + r * ROW,
        80,
        14,
        empty && on ? "off" : on ? "cmp" : "box",
        3
      );
    }
  }
  if (st.mode !== "dim")
    g += text(TX[0] + 50, 232, "512 × 8B = 4KiB", "sm mut");
  g +=
    rect(560, 125, 100, 70, st.frame ? "cmp" : "panel", 8) +
    text(610, 150, "프레임", "h") +
    rect(575, 160, 70, 24, "box", 4);
  if (st.tlb)
    g +=
      rect(285, 242, 100, 36, "cmp", 8) +
      text(335, 265, "TLB", "h") +
      text(395, 265, "hit", "b blue", "start");
  if (st.reads !== null)
    g +=
      text(20, 274, "테이블 읽기", "mut", "start") +
      text(100, 275, st.reads, "h hot", "start");
  if (st.dot) g += circle(st.dot[0], st.dot[1], 6, "act");
  return g;
}

export const viz: NetViz = {
  title: "x86-64 4단계 페이지 테이블 찾아가기",
  label:
    "x86-64 의 48비트 가상 주소를 9비트씩 네 인덱스로 나눠 4단계 테이블을 차례로 따라가 프레임에 닿는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const S = (steps: string[], caption: string) =>
      scenes.push({ svg: steps[steps.length - 1], steps, stepMs: 90, caption });

    S(
      [
        ...hold(2, draw({ gap: 0, lines: 0 })),
        ...tween(6, f => draw({ gap: lerp(0, 24, f), lines: 0 })),
        ...[1, 2, 3, 4].flatMap(n => hold(2, draw({ gap: 24, lines: n }))),
        ...tween(3, f => draw({ gap: lerp(24, 8, f) })),
        ...hold(3, draw({})),
      ],
      "48비트 주소가 9비트 넷과 12비트 오프셋으로 나뉩니다."
    );

    const s2: string[] = [];
    let from: [number, number] = [cx(0, 8), 68];
    for (let lv = 0; lv < 4; lv++) {
      const to: [number, number] = [TX[lv] + 50, rowY(WALK[lv])];
      s2.push(
        ...moveAlong([from, to], 4, (x, y) =>
          draw({ cell: lv, hit: lv, sel: WALK, dot: [x, y], reads: lv })
        )
      );
      s2.push(
        ...hold(
          2,
          draw({ cell: lv, hit: lv + 1, sel: WALK, dot: to, reads: lv + 1 })
        )
      );
      from = to;
    }
    s2.push(
      ...moveAlong([from, [560, 160]], 4, (x, y) =>
        draw({ hit: 4, sel: WALK, dot: [x, y], reads: 4 })
      )
    );
    s2.push(
      ...hold(
        3,
        draw({ hit: 4, sel: WALK, dot: [560, 160], reads: 4, frame: true })
      )
    );
    S(s2, "인덱스마다 테이블을 한 단계씩 읽어 프레임에 닿습니다.");

    const s3: string[] = [];
    from = [cx(0, 8), 68];
    for (let lv = 0; lv < 2; lv++) {
      const to: [number, number] = [TX[lv] + 50, rowY(SPARSE[lv])];
      s3.push(
        ...moveAlong([from, to], 4, (x, y) =>
          draw({ mode: "sparse", cell: lv, hit: lv, sel: SPARSE, dot: [x, y] })
        )
      );
      s3.push(
        ...hold(
          2,
          draw({ mode: "sparse", cell: lv, hit: lv + 1, sel: SPARSE, dot: to })
        )
      );
      from = to;
    }
    s3.push(
      ...hold(
        5,
        draw({ mode: "sparse", cell: 1, hit: 2, sel: SPARSE, dot: from })
      )
    );
    S(s3, "쓰지 않는 영역은 하위 테이블을 만들지 않습니다.");

    const s4: string[] = [];
    const pts: [number, number][] = [
      [(cx(0, 8) + cx(3, 8)) / 2, 68],
      [335, 242],
      [550, 165],
    ];
    s4.push(
      ...moveAlong(pts.slice(0, 2), 6, (x, y) =>
        draw({ mode: "dim", cell: -2, dot: [x, y], reads: 0, tlb: true })
      )
    );
    s4.push(
      ...hold(
        2,
        draw({ mode: "dim", cell: -2, dot: pts[1], reads: 0, tlb: true })
      )
    );
    s4.push(
      ...moveAlong(pts.slice(1), 6, (x, y) =>
        draw({ mode: "dim", dot: [x, y], reads: 0, tlb: true })
      )
    );
    s4.push(
      ...hold(
        4,
        draw({ mode: "dim", dot: [550, 165], reads: 0, tlb: true, frame: true })
      )
    );
    S(s4, "TLB hit 이면 테이블을 읽지 않고 프레임으로 갑니다.");
    return scenes;
  },
};
