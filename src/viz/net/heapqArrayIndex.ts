import {
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import {
  H,
  W,
  arrPos,
  at,
  dot,
  glide,
  jo,
  itemsOf,
  level,
  treePos,
  view,
  type Arr,
} from "./heapqCommon.ts";

export const TREE = [2, 5, 4, 9, 7, 8, 6];
export const parent = (i: number) => (i - 1) >> 1;
export const left = (i: number) => 2 * i + 1;
export const right = (i: number) => 2 * i + 2;
export const height = (n: number) => Math.floor(Math.log2(n));

const N = TREE.length;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const tag = (i: number, s: string, cls = "sm b hot") =>
  text(arrPos(i)[0], 226, s, cls);
const arch = (i: number, j: number, f: number) =>
  circle(
    lerp(arrPos(i)[0], arrPos(j)[0], f),
    238 - 26 * Math.sin(Math.PI * f),
    5,
    "act"
  );

function pick(i: number): Scene {
  const p = parent(i);
  const kids = [left(i), right(i)].filter(c => c < N);
  const cls = (upto: number): Record<number, string> => ({
    [i]: "act",
    ...(upto >= 1 ? { [p]: "cmp" } : {}),
    ...(upto >= 2 ? Object.fromEntries(kids.map(c => [c, "cmp"])) : {}),
  });
  const items = (upto: number) => itemsOf(TREE, cls(upto));
  const tags = (upto: number) =>
    (upto >= 1 ? tag(p, "부모") : "") +
    tag(i, "본인", "sm b") +
    (upto >= 2
      ? kids.map((c, k) => tag(c, k ? "오른쪽" : "왼쪽")).join("") +
        (kids.length < 2
          ? text(arrPos(left(i))[0] + 25, 226, "자식 없음", "sm b mut")
          : "")
      : "");
  const hot = (upto: number) => [
    ...(upto >= 1 ? [i] : []),
    ...(upto >= 2 ? kids : []),
  ];
  const up = tween(4, f =>
    view(
      items(0),
      N,
      { hot: hot(0) },
      dot(treePos(i), treePos(p), f) + arch(i, p, f) + tag(i, "본인", "sm b")
    )
  );
  const upDone = view(items(1), N, { hot: hot(1) }, tags(1));
  const down = tween(4, f =>
    view(
      items(1),
      N,
      { hot: hot(1) },
      tags(1) +
        kids.map(c => dot(treePos(i), treePos(c), f) + arch(i, c, f)).join("")
    )
  );
  const steps = [
    ...up,
    upDone,
    ...down,
    view(items(2), N, { hot: hot(2) }, tags(2)),
  ];
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: 120,
    caption:
      kids.length < 2
        ? "인덱스 " +
          i +
          " " +
          jo(i, "은", "는") +
          " 부모 " +
          p +
          " 만 있고 자식 자리는 배열 끝을 넘습니다."
        : "인덱스 " +
          i +
          " 의 부모는 " +
          p +
          ", 자식은 " +
          kids.join(" " + jo(kids[0], "과", "와") + " ") +
          " 입니다.",
  };
}

export const viz: NetViz = {
  title: "트리를 배열에 눕히면 인덱스로 오르내린다",
  label:
    "min-heap 7개 노드를 층 순서로 배열에 담고 인덱스로 부모와 자식을 찾는 과정",
  W,
  H,
  scenes(): Scene[] {
    const fly = Array.from({ length: 12 }, (_, s) => {
      const its = TREE.map((v, i) => {
        const f = clamp((s + 1 - i) / 5);
        const it = at(i, v);
        return f > 0
          ? glide({ ...it, t: it.t, a: treePos(i) }, it, f, 0, "box")
          : { ...it, a: null };
      });
      return view(its, N, {}, text(16, 18, "층 순서로 읽기", "h", "start"));
    });
    const bandSteps = tween(9, f => {
      const L = lerp(0, level(N - 1), f);
      return (
        rect(8, 50 + L * 48 - 24, 664, 48, "cmp", 8) +
        view(itemsOf(TREE), N, {}) +
        [0, 1, 2]
          .map(l => text(16, 54 + l * 48, "층 " + l, "sm mut", "start"))
          .join("")
      );
    });
    return [
      {
        svg: fly[fly.length - 1],
        steps: fly,
        stepMs: 120,
        caption: "노드가 층 순서로 배열 칸에 하나씩 내려앉습니다.",
      },
      pick(1),
      pick(2),
      pick(3),
      {
        svg:
          bandSteps[bandSteps.length - 1] +
          text(
            664,
            54 + level(N - 1) * 48,
            "높이 " + height(N),
            "b hot",
            "end"
          ),
        steps: [
          ...bandSteps.slice(0, -1),
          bandSteps[bandSteps.length - 1] +
            text(
              664,
              54 + level(N - 1) * 48,
              "높이 " + height(N),
              "b hot",
              "end"
            ),
        ],
        stepMs: 120,
        caption: "노드 7개는 층 0 부터 2 까지 놓이고 트리 높이는 2 입니다.",
      },
    ];
  },
};
