import {
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { heapInsertFrames, heapPollFrames } from "../ds/heapFrames.ts";
import {
  H,
  W,
  at,
  glide,
  jo,
  view,
  arrPos,
  itemsOf,
  swapSteps,
  type Arr,
  type Item,
  type Pt,
} from "./heapqCommon.ts";

export const STREAM = [7, 2, 9, 4, 8, 3];
export const K = 3;

const trim = (a: Arr): number[] => a.filter((v): v is number => v !== null);
const last = (fs: { a: Arr }[]) => trim(fs[fs.length - 1].a);

/** 값을 하나씩 넣고 크기가 K 를 넘으면 최솟값을 버리는 과정의 단계별 힙. */
export function topK(stream: number[], k: number) {
  let heap: number[] = [];
  const log: {
    v: number;
    before: number[];
    added: number[];
    evicted: number | null;
    after: number[];
  }[] = [];
  for (const v of stream) {
    const before = heap;
    const added = last(heapInsertFrames(before, v));
    let evicted: number | null = null;
    let after = added;
    if (added.length > k) {
      evicted = added[0];
      after = last(heapPollFrames(added));
    }
    log.push({ v, before, added, evicted, after });
    heap = after;
  }
  return { heap, log };
}

const SP = (n: number): Pt => [110 + n * 38, 200];
const BIN = (n: number): Pt => [612, 62 + n * 34];
const head = text(340, 16, "K = " + K + " · 최소 힙", "h");

const stream = (from: number) =>
  text(16, 204, "들어오는 값", "sm mut", "start") +
  STREAM.slice(from)
    .map(
      (v, j) =>
        circle(SP(from + j)[0], 200, 14, "box") +
        text(SP(from + j)[0], 204, v, "b")
    )
    .join("");

const binSvg = (ev: number[]) =>
  rect(560, 34, 104, 120, "soft", 8) +
  text(612, 28, "밀려난 값", "sm mut") +
  ev
    .map(
      (v, n) =>
        circle(BIN(n)[0], BIN(n)[1], 16, "box") +
        text(BIN(n)[0], BIN(n)[1] + 4, v, "b mut")
    )
    .join("");

const items = (a: number[], cls: Record<number, string> = {}): Item[] =>
  a.map((v, i) => at(i, v, cls[i] ?? "box"));
const find = (a: number[], v: number) => a.indexOf(v);
const morph = (
  from: number[],
  to: number[],
  f: number,
  cls: (v: number) => string = () => "box"
): Item[] =>
  to.map(v =>
    glide(at(find(from, v), v, cls(v)), at(find(to, v), v, cls(v)), f)
  );

export const viz: NetViz = {
  title: "상위 K개를 크기 K 의 힙으로 고른다",
  label:
    "크기 3 의 min-heap 에 값을 차례로 넣고 3 을 넘으면 최솟값을 밀어내는 과정(예시 값)",
  W,
  H,
  scenes(): Scene[] {
    const { log } = topK(STREAM, K);
    const ev: number[] = [];
    const scenes: Scene[] = [];
    const frame = (
      its: Item[],
      len: number,
      next: number,
      evicted: number[],
      extra = ""
    ) => view(its, len, {}, head + stream(next) + binSvg(evicted) + extra);
    const arrive = (j: number, steps: string[]) => {
      const e = log[j];
      const slot = e.before.length;
      const prev = e.before.map((v, i) => at(i, v));
      const from = SP(j);
      steps.push(
        ...tween(5, f => {
          const t = at(slot, e.v, "act");
          const it: Item = {
            v: e.v,
            cls: "act",
            t: [lerp(from[0], t.t[0], f), lerp(from[1], t.t[1], f)],
            a: f === 1 ? arrPos(slot) : null,
          };
          return frame([...prev, it], slot + 1, j + 1, [...ev]);
        })
      );
      const asAppended = [...e.before, e.v];
      if (asAppended.join() !== e.added.join())
        steps.push(
          ...tween(4, f =>
            frame(
              morph(asAppended, e.added, f, v => (v === e.v ? "act" : "box")),
              e.added.length,
              j + 1,
              [...ev]
            )
          )
        );
    };
    const evict = (j: number, steps: string[]) => {
      const e = log[j];
      if (e.evicted === null) return;
      const slot = BIN(ev.length);
      const it = at(0, e.evicted, "act");
      steps.push(
        ...tween(5, f => {
          const g = glide(it, { ...it, t: slot, a: slot }, f);
          return frame(
            [
              ...e.added.flatMap((v, i) => (i ? [at(i, v)] : [])),
              { ...g, a: f > 0.7 ? null : g.a },
            ],
            e.added.length,
            j + 1,
            [...ev]
          );
        })
      );
      ev.push(e.evicted);
      const F = heapPollFrames(e.added);
      const len = e.added.length - 1;
      const rest = e.added.map((v, i) => (i === 0 || i === len ? null : v));
      const lastV = e.added[len];
      steps.push(
        ...tween(4, f =>
          frame(
            [
              ...itemsOf(rest),
              glide(
                at(len, lastV, "act"),
                at(0, lastV, "act"),
                f,
                0,
                "act",
                -30
              ),
            ],
            len,
            j + 1,
            [...ev]
          )
        )
      );
      for (let k = 3; k < F.length; k++) {
        if (F[k].kind !== "compare" || F[k + 1].kind !== "swap") continue;
        steps.push(
          ...swapSteps(
            F[k].a,
            F[k].cur!,
            F[k].cmp!,
            4,
            len,
            () => head + stream(j + 1) + binSvg(ev)
          )
        );
      }
      steps[steps.length - 1] = frame(itemsOf(F[F.length - 1].a), len, j + 1, [
        ...ev,
      ]);
    };
    const mk = (steps: string[], caption: string) =>
      scenes.push({
        svg: steps[steps.length - 1],
        steps,
        stepMs: 80,
        caption,
      });
    {
      const steps: string[] = [];
      for (let j = 0; j < K; j++) arrive(j, steps);
      mk(steps, "처음 " + K + "개는 밀려나지 않고 쌓입니다.");
    }
    for (let j = K; j < STREAM.length; j++) {
      const steps: string[] = [];
      arrive(j, steps);
      evict(j, steps);
      const e = log[j];
      mk(
        steps,
        e.evicted === e.v
          ? e.v +
              " " +
              jo(e.v, "은", "는") +
              " 가장 작아 들어오자마자 밀려납니다."
          : e.v +
              " " +
              jo(e.v, "이", "가") +
              " 들어오면 최솟값 " +
              e.evicted +
              " " +
              jo(e.evicted!, "이", "가") +
              " 밀려납니다."
      );
    }
    const fin = log[log.length - 1].after;
    const done = tween(2, f =>
      frame(
        items(
          fin,
          Object.fromEntries(fin.map((_, i) => [i, f > 0.5 ? "cmp" : "box"]))
        ),
        fin.length,
        STREAM.length,
        [...ev]
      )
    );
    mk(done, "남은 힙 " + K + "개가 상위 " + K + "개입니다.");
    return scenes;
  },
};
