import { arrow, moveAlong, rect, text, type NetViz } from "./svg.ts";
import { hold, node, sc, type Pt, type St } from "./crsKit.ts";

const ROWY = [85, 195];
const HEAD = ["List · unstable · ===", "ImmutableList · stable · equals"];
const CHILD = ["자식 A", "자식 B"];
const LETTERS = ["a", "b", "c"];
const SLOT_X = 261;
const ARR_X = 383;

export type Kind = "ref" | "deep";

/** 건너뜀 여부. 내용은 늘 같고 인스턴스 번호만 다를 수 있다. */
export const outcome = (kind: Kind, slotId: number, argId: number) =>
  (kind === "ref" ? slotId === argId : true) ? "skip" : "run";

/** 같은 목록을 비교할 때 읽는 칸 수. */
export const compares = (kind: Kind) => (kind === "ref" ? 1 : LETTERS.length);

type RS = {
  slot: number | null;
  arr: { p: Pt; id: number } | null;
  scan: number;
  hot: boolean;
  mark: string;
  child: St;
  tag: string;
};
const rs = (o: Partial<RS> = {}): RS => ({
  slot: null,
  arr: null,
  scan: 0,
  hot: false,
  mark: "",
  child: "idle",
  tag: "",
  ...o,
});

function chip(cx: number, cy: number, id: number, hot: boolean, scan: number) {
  let g = text(cx, cy - 16, "#" + id, hot ? "sm b hot" : "sm b");
  LETTERS.forEach((l, k) => {
    g +=
      rect(cx - 33 + k * 22, cy - 12, 22, 24, k < scan ? "cmp" : "box", 3) +
      text(cx - 22 + k * 22, cy + 4, l, "mono sm");
  });
  return g;
}

function draw(rows: RS[], src: string): string {
  let g = node(20, 110, 100, 56, "부모", "idle", src);
  let head = "";
  rows.forEach((s, r) => {
    const y = ROWY[r];
    head += text(222, y - 34, HEAD[r], "sm b mut", "start");
    g += rect(220, y - 28, 210, 56, "panel", 6);
    if (s.slot === null) g += rect(228, y - 12, 66, 24, "soft", 4);
    else g += chip(SLOT_X, y, s.slot, s.hot, s.scan);
    if (s.mark)
      g += text(
        322,
        y + 4,
        s.mark,
        s.mark === "같음" ? "sm b blue" : "sm b hot"
      );
    g += arrow(430, y, 470, y, "wire");
    g += node(470, y - 22, 130, 44, CHILD[r], s.child, s.tag);
    if (s.arr) g += chip(s.arr.p[0], s.arr.p[1], s.arr.id, s.hot, s.scan);
  });
  return g + head;
}

const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);
const route = (x: number, r: number): Pt[] => [
  [125, 138],
  [x, 138],
  [x, ROWY[r]],
];

/** 부모가 목록을 내려보내고 두 자식이 각자 방식으로 비교하는 한 번의 재구성. */
function pass(
  slot: [number, number],
  id: number,
  src: string,
  scanB: boolean,
  solo = false
): string[] {
  const out: string[] = [];
  const act = (r: number) => !solo || r === 0;
  const moves = [0, 1].map(r => mv(route(ARR_X, r), 9));
  moves[0].forEach((_, k) =>
    out.push(
      draw(
        [0, 1].map(r =>
          act(r)
            ? rs({ slot: slot[r], arr: { p: moves[r][k], id } })
            : rs({ slot: slot[r] })
        ),
        src
      )
    )
  );
  const arrAt = (r: number) => ({ p: [ARR_X, ROWY[r]] as Pt, id });
  for (let k = 1; k <= 3; k++)
    out.push(
      draw(
        [
          rs({ slot: slot[0], arr: arrAt(0), hot: true }),
          act(1)
            ? rs({
                slot: slot[1],
                arr: arrAt(1),
                hot: !scanB,
                scan: scanB ? k : 0,
              })
            : rs({ slot: slot[1] }),
        ],
        src
      )
    );
  const res = [0, 1].map(r => outcome(r ? "deep" : "ref", slot[r], id));
  const fin = (child: boolean) =>
    draw(
      [0, 1].map(r =>
        !act(r)
          ? rs({ slot: slot[r] })
          : rs({
              slot: res[r] === "run" ? id : slot[r],
              arr: res[r] === "run" ? null : arrAt(r),
              scan: r && scanB ? 3 : 0,
              hot: r === 0 || !scanB,
              mark: res[r] === "skip" ? "같음" : "다름",
              child: child ? (res[r] === "run" ? "run" : "skip") : "idle",
              tag: child ? (res[r] === "run" ? "실행" : "건너뜀") : "",
            })
      ),
      src
    );
  out.push(fin(false), ...hold(fin(true), 4));
  return out;
}

export const viz: NetViz = {
  title: "목록을 내려보낼 때 List 와 ImmutableList 의 비교가 다릅니다",
  label:
    "부모가 목록을 자식에게 내려보낼 때 unstable 인 List 는 === 로, stable 인 ImmutableList 는 equals 로 slot table 의 지난 값과 비교해 자식을 실행하거나 건너뛰는 과정",
  W: 680,
  H: 260,
  scenes() {
    const s1: string[] = [];
    const m = [0, 1].map(r => mv(route(SLOT_X, r), 9));
    m[0].forEach((_, k) =>
      s1.push(
        draw(
          [0, 1].map(r => rs({ arr: { p: m[r][k], id: 1 } })),
          "map() 새 리스트"
        )
      )
    );
    const first = (c: boolean) =>
      draw(
        [0, 1].map(() =>
          rs({ slot: 1, child: c ? "run" : "idle", tag: c ? "실행" : "" })
        ),
        "map() 새 리스트"
      );
    s1.push(first(false), ...hold(first(true), 4));
    return [
      sc(
        "처음에는 두 자식이 모두 실행되고 목록 #1 을 slot table 에 저장합니다.",
        s1,
        85
      ),
      sc(
        "부모가 같은 목록 #1 을 다시 내려보내면 List 는 === 한 번으로 같음을 확인하고 건너뜁니다.",
        pass([1, 1], 1, "같은 참조 재전달", false, true),
        85
      ),
      sc(
        "내용은 같고 인스턴스만 새 #2 면 List 는 === 에서 달라 실행되고, ImmutableList 는 원소를 하나씩 비교해 건너뜁니다.",
        pass([1, 1], 2, "map() 새 리스트", true),
        85
      ),
      sc(
        "캐시한 #2 를 다시 내려보내면 List 는 === 한 번으로 건너뛰고, ImmutableList 는 slot 에 남은 #1 과 원소를 다시 비교합니다.",
        pass([2, 1], 2, "remember 캐시", true),
        85
      ),
    ];
  },
};
