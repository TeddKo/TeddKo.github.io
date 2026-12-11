import { lerp, text, tween, type NetViz, type Scene } from "./svg.ts";
import { HEAP, INSERTED, heapInsertFrames } from "../ds/heapFrames.ts";
import {
  H,
  jo,
  PRE,
  SW,
  W,
  arrPos,
  dot,
  itemsOf,
  size,
  swapSteps,
  treePos,
  view,
} from "./heapqCommon.ts";

export const FRAMES = heapInsertFrames(HEAP, INSERTED);
const head = text(16, 18, "새 값 " + INSERTED + " 삽입", "h", "start");

export const viz: NetViz = {
  title: "힙에 값을 넣으면 위로 올라간다",
  label: "min-heap 에 값 3 을 배열 끝에 붙이고 부모와 비교해 위로 올리는 과정",
  W,
  H,
  scenes(): Scene[] {
    const F = FRAMES;
    const len0 = size(F[0].a);
    const sweep: string[] = [];
    const doneEdges: number[] = [];
    for (let c = 1; c < len0; c++) {
      const p = (c - 1) >> 1;
      for (const f of [0.5, 1])
        sweep.push(
          view(
            itemsOf(F[0].a),
            len0,
            { hot: doneEdges },
            dot(treePos(p), treePos(c), f) +
              text(16, 18, "부모 ≤ 자식", "h", "start")
          )
        );
      doneEdges.push(c);
    }
    sweep[sweep.length - 1] = view(
      itemsOf(F[0].a),
      len0,
      { hot: doneEdges },
      text(16, 18, "부모 ≤ 자식", "h", "start")
    );
    const scenes: Scene[] = [
      {
        svg: sweep[sweep.length - 1],
        steps: sweep,
        stepMs: 120,
        caption: "모든 부모가 자식보다 작거나 같은 min-heap 입니다.",
      },
    ];
    const ap = F[1];
    const slot = ap.cur!;
    const rest = ap.a.map((v, k) => (k === slot ? null : v));
    const drop = tween(8, f => {
      const t = treePos(slot);
      const a = arrPos(slot);
      return view(
        [
          ...itemsOf(rest),
          {
            v: INSERTED,
            cls: "act",
            t: [t[0], lerp(t[1] - 60, t[1], f)],
            a: [a[0], lerp(a[1] - 60, a[1], f)],
          },
        ],
        slot + 1,
        {},
        head
      );
    });
    scenes.push({
      svg: drop[drop.length - 1],
      steps: drop,
      stepMs: 120,
      caption:
        INSERTED +
        " " +
        jo(INSERTED, "이", "가") +
        " 배열 끝, 트리의 다음 빈 자리에 떨어집니다.",
    });
    for (let k = 2; k < F.length; k++) {
      if (F[k].kind !== "compare") continue;
      const i = F[k].cur!;
      const p = F[k].cmp!;
      const a = F[k].a;
      const len = size(a);
      const v = a[i]!;
      const swaps = F[k + 1].kind === "swap";
      const tagAt = (s: string) =>
        text(treePos(p)[0] + 22, treePos(p)[1] + 4, s, "sm b hot", "start");
      const s1 = view(itemsOf(a, { [i]: "act" }), len, {}, head);
      const s2 = view(
        itemsOf(a, { [i]: "act", [p]: "cmp" }),
        len,
        { hot: [i] },
        head + tagAt(v + (swaps ? " < " : " ≥ ") + a[p]!)
      );
      if (swaps) {
        const sw = swapSteps(a, i, p, SW, len, () => head, { hot: [i] });
        sw[sw.length - 1] = view(
          itemsOf(F[k + 1].a, { [p]: "act" }),
          len,
          {},
          head
        );
        const steps = [s1, s2, ...sw].slice(2 - PRE);
        scenes.push({
          svg: steps[steps.length - 1],
          steps,
          stepMs: 120,
          caption:
            v +
            " " +
            jo(v, "이", "가") +
            " 부모 " +
            a[p] +
            " 보다 작아서 자리를 바꿔 올라갑니다.",
        });
      } else {
        const steps = [s1, s2, s2];
        scenes.push({
          svg: s2,
          steps,
          stepMs: 120,
          caption:
            "루트 " +
            a[p] +
            " 보다 작지 않아 " +
            v +
            " " +
            jo(v, "은", "는") +
            " 여기서 멈춥니다.",
        });
      }
    }
    return scenes;
  },
};
