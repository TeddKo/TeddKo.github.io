import {
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01, fade } from "./rvlcKit.ts";

type Pt = [number, number];
type Item = { n: number; y: number; op: number };
type View = { x: number; y: number; op: number; val: string };
type Tag = { label: string; op: number };
type F = {
  item: Item | null;
  view: View | null;
  tag: Tag | null;
  state: number;
  dot: Pt | null;
};

const ITEM_Y = 120;
const VIEW_IN = (y: number): Pt => [200, y + 8];
const WAIT: Pt = [390, 71];
const TRASH: Pt = [390, 131];
const STATE_C: Pt = [414, 213];
const DOT_PATH: Pt[] = [
  STATE_C,
  [335, 213],
  [335, ITEM_Y + 22],
  [300, ITEM_Y + 22],
];

function along(pts: Pt[], t: number): Pt {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = Math.min(1, d / len[k]);
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
}

function frame(o: F): string {
  let g =
    rect(20, 34, 300, 214, "panel", 8) +
    text(170, 52, "LazyColumn 항목", "b") +
    rect(350, 34, 310, 214, "panel", 8) +
    rect(370, 62, 270, 48, "soft", 8) +
    text(632, 90, "재사용 대기", "sm mut", "end") +
    rect(370, 122, 270, 48, "soft", 8) +
    text(632, 150, "폐기", "sm mut", "end") +
    rect(370, 190, 270, 46, "box", 8) +
    text(632, 218, "State", "b", "end") +
    chip(384, 196, 60, 34, String(o.state), "box");
  if (o.item) {
    const it = o.item;
    g += fade(
      rect(40, it.y, 260, 44, "box", 8) +
        text(52, it.y + 27, "#" + it.n, "b", "start"),
      it.op
    );
  }
  if (o.tag && o.item)
    g += chip(122, o.item.y + 8, 70, 28, o.tag.label, "act", 6, o.tag.op);
  if (o.view)
    g += chip(o.view.x, o.view.y, 96, 28, o.view.val, "bluebox", 6, o.view.op);
  if (o.dot) g += circle(o.dot[0], o.dot[1], 8, "act");
  return g;
}

const none: F = { item: null, view: null, tag: null, state: 1, dot: null };
const at = (y: number, op = 1): Item => ({ n: 1, y, op });
const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});

export const viz: NetViz = {
  title: "AndroidView 안 View 의 수명",
  label:
    "AndroidView 의 View 가 factory 로 만들어지고, State 가 바뀔 때마다 update 가 다시 불리며, 화면을 벗어나면 onReset 후 재사용 대기로 가고 새 항목에 재사용되어 update 만 불리고, 더 쓰이지 않으면 onRelease 후 버려지는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const v = (val: string, p: Pt, op = 1): View => ({
      x: p[0],
      y: p[1],
      op,
      val,
    });
    const s1 = tween(6, f =>
      frame({
        ...none,
        item: at(ITEM_Y, clamp01(f * 4)),
        tag: { label: "factory", op: clamp01((f - 0.3) * 3) },
        view: v("View 1", VIEW_IN(ITEM_Y), clamp01((f - 0.6) * 2.5)),
      })
    );
    const s2 = tween(10, f => {
      const k = f < 0.5 ? 0 : 1;
      const u = clamp01((f - k * 0.5) / 0.5);
      const arrived = u > 0.85;
      return frame({
        item: at(ITEM_Y),
        state: 2 + k,
        dot: u > 0 && u < 0.85 ? along(DOT_PATH, u / 0.85) : null,
        tag: arrived ? { label: "update", op: 1 } : null,
        view: v("View " + (arrived ? 2 + k : 1 + k), VIEW_IN(ITEM_Y)),
      });
    });
    const s3 = tween(7, f =>
      frame({
        ...none,
        state: 3,
        item: at(
          lerp(ITEM_Y, 50, clamp01((f - 0.3) / 0.7)),
          1 - clamp01((f - 0.3) / 0.6)
        ),
        tag: {
          label: "onReset",
          op: f < 0.3 ? clamp01(f * 4) : 1 - clamp01((f - 0.3) * 3),
        },
        view:
          f < 0.3
            ? v("View 3", VIEW_IN(ITEM_Y))
            : v(
                "View",
                along(
                  [VIEW_IN(ITEM_Y), [335, ITEM_Y + 8], [335, WAIT[1]], WAIT],
                  (f - 0.3) / 0.7
                )
              ),
      })
    );
    const s4 = tween(8, f => {
      const u = clamp01(f / 0.6);
      const w = clamp01((f - 0.6) / 0.4);
      const y = lerp(150, ITEM_Y, u);
      return frame({
        item: { n: 2, y, op: u },
        state: 1,
        view:
          f < 0.6
            ? v(
                "View",
                along([WAIT, [335, WAIT[1]], [335, y + 8], VIEW_IN(y)], u)
              )
            : v(w > 0.85 ? "View 1" : "View", VIEW_IN(ITEM_Y)),
        dot: w > 0 && w < 0.85 ? along(DOT_PATH, w / 0.85) : null,
        tag: w > 0.85 ? { label: "update", op: 1 } : null,
      });
    });
    const s5 = tween(7, f => {
      const t = clamp01((f - 0.3) / 0.7);
      return frame({
        ...none,
        item: { n: 2, y: ITEM_Y, op: 1 - clamp01((f - 0.3) / 0.5) },
        tag: {
          label: "onRelease",
          op: f < 0.3 ? clamp01(f * 4) : 1 - clamp01((f - 0.3) * 3),
        },
        view:
          f < 0.3
            ? v("View 1", VIEW_IN(ITEM_Y))
            : v(
                "View",
                along(
                  [VIEW_IN(ITEM_Y), [335, ITEM_Y + 8], [335, TRASH[1]], TRASH],
                  t
                )
              ),
      });
    });
    return [
      sc(
        s1,
        "항목이 composition 에 들어오면 factory 가 View 를 한 번 만듭니다."
      ),
      sc(
        s2,
        "update 는 View 가 만들어진 뒤 처음 불리고 읽은 State 가 바뀔 때마다 다시 불립니다."
      ),
      sc(
        s3,
        "항목이 화면을 벗어나면 onReset 이 불리고 View 는 재사용 대기로 갑니다."
      ),
      sc(
        s4,
        "새 항목은 factory 없이 대기 중인 View 를 받아 update 만 부릅니다."
      ),
      sc(
        s5,
        "더 쓰이지 않고 composition 을 떠나면 onRelease 가 불리고 View 는 버려집니다."
      ),
    ];
  },
};
