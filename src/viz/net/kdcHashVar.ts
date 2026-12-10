import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { chip, fly, scene, type Pt } from "./kdcKit.ts";

/** 예시 해시: 프로퍼티 x 값이 곧 버킷 번호. */
export const bucketOf = (x: number) => x;
export function sim() {
  const m = { x: 1 };
  const stored = bucketOf(m.x);
  m.x = 2;
  const foundAfterMutate = bucketOf(m.x) === stored;
  const frozen = { x: 1 };
  const copied = { ...frozen, x: 2 };
  const foundAfterCopy = bucketOf(frozen.x) === stored;
  return {
    stored,
    foundAfterMutate,
    foundAfterCopy,
    copiedBucket: bucketOf(copied.x),
  };
}

const BX = (k: number) => 330 + 85 * k;

type S = {
  kw?: string;
  x?: number;
  inSet?: boolean;
  ptr?: number | null;
  m2y?: number | null;
  res?: string;
  over?: string;
};
function draw(s: S): string {
  const {
    kw = "var",
    x = 1,
    inSet = true,
    ptr = null,
    m2y = null,
    res = "",
    over = "",
  } = s;
  let g =
    rect(30, 30, 140, 60, "panel", 8) +
    text(100, 47, "m", "h") +
    chip(100, 72, 110, kw + " x = " + x, kw === "val" ? "cmp" : "box") +
    text(100, 106, "해시 " + x, "sm hot");
  if (m2y !== null)
    g +=
      rect(30, m2y, 140, 60, "panel", 8) +
      text(100, m2y + 17, "m.copy(x = 2)", "sm mut mono") +
      chip(100, m2y + 42, 110, "val x = 2");
  for (let k = 0; k < 4; k++) {
    g +=
      rect(BX(k) - 35, 110, 70, 60, "panel", 8) +
      text(BX(k), 126, String(k), "sm mut");
  }
  if (inSet)
    g +=
      chip(BX(bucketOf(1)), 150, 44, "m") +
      text(640, 30, "size 1", "sm mut mono", "end");
  if (ptr !== null)
    g += circle(ptr, 94, 6, "bluebox") + text(ptr, 82, "현재 해시", "sm blue");
  if (res)
    g +=
      res === "true"
        ? chip(600, 56, 70, res, "cmp")
        : text(600, 60, res, "h hot");
  return g + over;
}
const dot = (p: Pt) => circle(p[0], p[1], 7, "act");

export const viz: NetViz = {
  title: "var 프로퍼티를 바꾸면 해시 버킷에서 길을 잃습니다",
  label:
    "var 프로퍼티를 가진 data class 객체를 해시 셋에 넣은 뒤 값을 바꾸면 해시가 달라져 contains 가 false 가 되고, val 이면 copy 로 새 객체를 만들어 원본이 계속 찾아지는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    const r = sim();
    const b1 = BX(r.stored);
    const b2 = BX(r.copiedBucket);
    const add = fly([170, 60], [b1, 60], 5).concat(fly([b1, 60], [b1, 140], 3));
    const s1 = [
      draw({ inSet: false }),
      ...add.map(p => draw({ inSet: false, over: dot(p) })),
      draw({}),
    ];
    const s2 = [
      draw({ x: 1, ptr: b1 }),
      draw({ x: 2, ptr: b1 }),
      ...tween(5, f => draw({ x: 2, ptr: b1 + (b2 - b1) * f })),
    ];
    const look = fly([170, 60], [b2, 60], 5).concat(
      fly([b2, 60], [b2, 104], 2)
    );
    const s3 = [
      ...look.map(p => draw({ x: 2, over: dot(p) })),
      draw({ x: 2, over: text(b2, 108, "×", "h hot") }),
      draw({
        x: 2,
        res: String(r.foundAfterMutate),
        over: text(b2, 108, "×", "h hot"),
      }),
    ];
    const s4 = [
      draw({}),
      draw({ kw: "val" }),
      ...tween(5, f => draw({ kw: "val", m2y: 115 + 65 * f })),
      draw({ kw: "val", m2y: 180 }),
    ];
    const look1 = fly([170, 60], [b1, 60], 4).concat(
      fly([b1, 60], [b1, 112], 2)
    );
    const s5 = [
      ...look1.map(p => draw({ kw: "val", m2y: 180, over: dot(p) })),
      draw({ kw: "val", m2y: 180, res: String(r.foundAfterCopy) }),
    ];
    return [
      scene(
        "m 을 해시 셋에 넣으면 해시 1 에 해당하는 버킷에 놓입니다. (예시 해시)",
        s1
      ),
      scene("m.x 를 2 로 바꾸면 해시가 가리키는 버킷만 옮겨 갑니다.", s2),
      scene(
        "contains(m) 은 버킷 2 를 뒤지지만 비어 있어 false 이고 size 는 1 그대로입니다.",
        s3
      ),
      scene("m.copy(x = 2) 가 새 객체를 만들고 m 은 그대로 남습니다.", s4),
      scene("m 은 버킷 1 에 그대로 있어 contains(m) 은 true 입니다.", s5),
    ];
  },
};
