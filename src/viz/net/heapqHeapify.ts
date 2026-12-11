import { arrow, lerp, text, tween, type NetViz, type Scene } from "./svg.ts";
import {
  H,
  PRE,
  SW,
  W,
  itemsOf,
  jo,
  swapSteps,
  treePos,
  view,
  type Arr,
  type Pt,
} from "./heapqCommon.ts";

export const INPUT = [9, 7, 8, 1, 2, 3, 4];

type Move = { s: number; i: number; c: number; before: Arr; after: Arr };

/** 마지막 부모부터 루트까지 sift-down 을 적용하며 교환 기록을 모은다. */
export function heapify(values: number[]) {
  const a: Arr = [...values];
  const moves: Move[] = [];
  const starts: number[] = [];
  const n = a.length;
  for (let s = (n >> 1) - 1; s >= 0; s--) {
    starts.push(s);
    let i = s;
    for (;;) {
      const l = 2 * i + 1;
      if (l >= n) break;
      const c = l + 1 < n && a[l + 1]! < a[l]! ? l + 1 : l;
      if (a[i]! <= a[c]!) break;
      const before = [...a];
      [a[i], a[c]] = [a[c], a[i]];
      moves.push({ s, i, c, before, after: [...a] });
      i = c;
    }
  }
  return { out: a as number[], moves, starts };
}

const head = (s: string) => text(16, 18, s, "h", "start");
const ptr = (p: Pt, s: string, d = 54) =>
  arrow(p[0] + d, p[1], p[0] + 21, p[1], "wire hot") +
  text(p[0] + d + 4, p[1] + 4, s, "sm b hot", "start");

export const viz: NetViz = {
  title: "배열을 한 번에 힙으로 만든다",
  label:
    "배열 [9, 7, 8, 1, 2, 3, 4] 의 마지막 부모부터 루트까지 sift-down 을 적용해 힙으로 만드는 과정",
  W,
  H,
  scenes(): Scene[] {
    const { out, moves, starts } = heapify(INPUT);
    const n = INPUT.length;
    const leaves = Array.from(
      { length: n - starts[0] - 1 },
      (_, k) => starts[0] + 1 + k
    );
    const offs = Object.fromEntries(leaves.map(l => [l, "off"]));
    const h = head("sift-down");
    const first = tween(8, f => {
      const d = f < 0.5 ? 0 : (f - 0.5) * 2;
      return view(
        itemsOf(INPUT, f > 0.3 ? offs : {}),
        n,
        {},
        h +
          (d > 0
            ? ptr(treePos(starts[0]), "마지막 부모", lerp(110, 54, d))
            : "")
      );
    });
    const scenes: Scene[] = [
      {
        svg: first[first.length - 1],
        steps: first,
        stepMs: 90,
        caption: "마지막 부모 " + INPUT[starts[0]] + " 에서 시작합니다.",
      },
    ];
    let cur = starts[0];
    for (const s of starts) {
      const mine = moves.filter(m => m.s === s);
      const start = mine.length ? mine[0].before : INPUT;
      const from = treePos(cur);
      const to = treePos(s);
      const steps: string[] =
        cur === s
          ? []
          : tween(3, f =>
              view(
                itemsOf(start, offs),
                n,
                {},
                h +
                  ptr(
                    [lerp(from[0], to[0], f), lerp(from[1], to[1], f)],
                    "현재"
                  )
              )
            );
      cur = s;
      for (const m of mine) {
        const kids = [2 * m.i + 1, 2 * m.i + 2].filter(x => x < n);
        const p = treePos(m.i);
        const cl = {
          ...offs,
          [m.i]: "act",
          ...Object.fromEntries(kids.map(x => [x, "cmp"])),
        };
        if (!steps.length)
          steps.push(
            view(
              itemsOf(m.before, { ...offs, [m.i]: "act" }),
              n,
              {},
              h + ptr(p, "현재")
            )
          );
        steps.push(
          view(itemsOf(m.before, cl), n, { hot: [m.c] }, h + ptr(p, "현재"))
        );
        const sw = swapSteps(
          m.before,
          m.i,
          m.c,
          SW,
          n,
          () => h,
          { hot: [m.c] },
          offs
        );
        sw[sw.length - 1] = view(
          itemsOf(m.after, { ...offs, [m.c]: "act" }),
          n,
          {},
          h + ptr(treePos(m.c), "현재")
        );
        steps.push(...sw);
      }
      const v = mine[0].before[mine[0].i]!;
      const kidsV = mine.map(m => m.before[m.c]!);
      scenes.push({
        svg: steps[steps.length - 1],
        steps,
        stepMs: 90,
        caption:
          mine.length > 1
            ? v +
              " " +
              jo(v, "이", "가") +
              " 작은 자식 " +
              kidsV.join(", ") +
              " 와 차례로 자리를 바꿔 내려갑니다."
            : v +
              " " +
              jo(v, "이", "가") +
              " 작은 자식 " +
              kidsV[0] +
              " " +
              jo(kidsV[0], "과", "와") +
              " 자리를 바꿉니다.",
      });
    }
    const done: number[] = [];
    const sweep = Array.from({ length: n - 1 }, (_, k) => {
      done.push(k + 1);
      return view(itemsOf(out), n, { hot: [...done] }, head("부모 ≤ 자식"));
    });
    scenes.push({
      svg: sweep[sweep.length - 1],
      steps: sweep,
      stepMs: 90,
      caption:
        "결과는 [" +
        out.join(", ") +
        "], 모든 부모가 자식보다 작거나 같습니다.",
    });
    return scenes;
  },
};
