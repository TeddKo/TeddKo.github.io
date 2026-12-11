import { circle, text, tween, type NetViz, type Scene } from "./svg.ts";
import { POLL_HEAP, heapPollFrames } from "../ds/heapFrames.ts";
import {
  H,
  jo,
  PRE,
  SW,
  W,
  arrPos,
  at,
  glide,
  itemsOf,
  size,
  swapSteps,
  treePos,
  view,
} from "./heapqCommon.ts";

export const FRAMES = heapPollFrames(POLL_HEAP);
const head = text(16, 18, "최솟값 꺼내기", "h", "start");
const BIN: [number, number] = [612, 62];
const bin = (v?: number) =>
  circle(612, 62, 20, "soft") +
  text(612, 30, "꺼낸 값", "sm mut") +
  (v === undefined
    ? ""
    : circle(BIN[0], BIN[1], 16, "act") + text(BIN[0], BIN[1] + 4, v, "b inv"));

export const viz: NetViz = {
  title: "힙에서 최솟값을 꺼내면 아래로 내려간다",
  label:
    "min-heap 의 루트를 꺼내고 마지막 원소를 루트로 옮겨 더 작은 자식과 바꾸며 내리는 과정",
  W,
  H,
  scenes(): Scene[] {
    const F = FRAMES;
    const n = size(F[0].a);
    const root = F[0].a[0]!;
    const last = F[0].a[n - 1]!;
    const out = tween(9, f => {
      const it = at(0, root, "act");
      const g = glide(it, { ...it, t: BIN, a: BIN }, f);
      return view(
        [...itemsOf(F[0].a.map((v, k) => (k === 0 ? null : v))), g],
        n,
        {},
        head + bin()
      );
    });
    out[out.length - 1] = view(
      itemsOf(F[0].a.map((v, k) => (k === 0 ? null : v))),
      n,
      {},
      head + bin(root)
    );
    const mv = tween(9, f => {
      const rest = F[0].a.map((v, k) => (k === 0 || k === n - 1 ? null : v));
      const g = glide(
        at(n - 1, last, "act"),
        at(0, last, "act"),
        f,
        0,
        "act",
        -30
      );
      return view([...itemsOf(rest), g], n - 1, {}, head + bin(root));
    });
    mv[mv.length - 1] = view(
      itemsOf(F[2].a, { 0: "act" }),
      n - 1,
      {},
      head + bin(root)
    );
    const scenes: Scene[] = [
      {
        svg: out[out.length - 1],
        steps: out,
        stepMs: 120,
        caption:
          "루트 " +
          root +
          " " +
          jo(root, "이", "가") +
          " 최솟값으로 꺼내집니다.",
      },
      {
        svg: mv[mv.length - 1],
        steps: mv,
        stepMs: 120,
        caption:
          "마지막 원소 " +
          last +
          " " +
          jo(last, "이", "가") +
          " 빈 루트 자리로 올라갑니다.",
      },
    ];
    const len = n - 1;
    for (let k = 3; k < F.length; k++) {
      if (F[k].kind !== "compare") continue;
      const i = F[k].cur!;
      const c = F[k].cmp!;
      const a = F[k].a;
      const kids = [2 * i + 1, 2 * i + 2].filter(x => x < len);
      const v = a[i]!;
      const swaps = F[k + 1].kind === "swap";
      const cmpCls = {
        [i]: "act",
        ...Object.fromEntries(kids.map(x => [x, "cmp"])),
      };
      const tagAt = (s: string) =>
        text(treePos(c)[0] + 22, treePos(c)[1] + 4, s, "sm b hot", "start");
      const s1 = view(itemsOf(a, { [i]: "act" }), len, {}, head + bin(root));
      const s2 = view(
        itemsOf(a, cmpCls),
        len,
        { hot: [c] },
        head + bin(root) + tagAt(v + (swaps ? " > " : " ≤ ") + a[c]!)
      );
      if (swaps) {
        const sw = swapSteps(a, i, c, SW, len, () => head + bin(root), {
          hot: [c],
        });
        sw[sw.length - 1] = view(
          itemsOf(F[k + 1].a, { [c]: "act" }),
          len,
          {},
          head + bin(root)
        );
        const steps = [s1, s2, ...sw].slice(2 - PRE);
        scenes.push({
          svg: steps[steps.length - 1],
          steps,
          stepMs: 120,
          caption:
            "두 자식 " +
            kids.map(x => a[x]).join(", ") +
            " 중 작은 " +
            a[c] +
            " " +
            jo(a[c]!, "과", "와") +
            " 바꿔 " +
            v +
            " " +
            jo(v, "이", "가") +
            " 내려갑니다.",
        });
      }
    }
    const fin = F[F.length - 1].a;
    const stopI = F.find(f => f.kind === "stop")!.cur!;
    const ghosts = [2 * stopI + 1, 2 * stopI + 2];
    const noKids = (s: number) =>
      view(
        itemsOf(fin, { [stopI]: "act" }),
        len,
        { ghost: s ? ghosts : [] },
        head +
          bin(root) +
          (s > 1
            ? text(
                treePos(stopI)[0] + 22,
                treePos(stopI)[1] + 4,
                "자식 없음",
                "sm b mut",
                "start"
              )
            : "")
      );
    const stopSteps = [noKids(0), noKids(1), noKids(2)];
    scenes.push({
      svg: stopSteps[2],
      steps: stopSteps,
      stepMs: 120,
      caption:
        fin[stopI] +
        " " +
        jo(fin[stopI]!, "은", "는") +
        " 자식이 없는 자리에서 멈추고 힙 속성이 돌아옵니다.",
    });
    return scenes;
  },
};
