import {
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01, fade } from "./rvlcKit.ts";

const K = [0, 1, 2];
const slotY = (k: number) => 88 + 56 * k;
const ease = (t: number) => t * t * (3 - 2 * t);

type St = {
  lh: { k: number; p: number; filled: boolean }[];
  lc: { k: number; p: number }[];
  rh: { k: number; p: number }[];
  rc: { k: number; p: number }[];
  lbl: string;
  lblR: string;
  div: number;
  deco: boolean;
};

const base: St = {
  lh: [],
  lc: K.map(k => ({ k, p: 0 })),
  rh: [],
  rc: K.map(k => ({ k, p: 0 })),
  lbl: "",
  lblR: "",
  div: 0,
  deco: false,
};

function draw(s: St): string {
  let g =
    rect(10, 34, 320, 216, "panel", 8) +
    text(170, 52, "RecyclerView", "b") +
    rect(350, 34, 320, 216, "panel", 8) +
    text(510, 52, "LazyColumn", "b") +
    text(135, 128, "Adapter", "b") +
    rect(100, 150, 70, 44, "box", 6) +
    text(475, 128, "items { }", "b") +
    rect(440, 150, 70, 44, "box", 6);
  for (const k of K)
    g +=
      rect(215, slotY(k), 100, 34, "soft", 6) +
      rect(555, slotY(k), 100, 34, "soft", 6);
  g += text(135, 142, s.lbl, "sm blue") + text(475, 142, s.lblR, "sm blue");
  if (s.deco) g += text(198, 205, "ItemDecoration", "sm blue", "end");
  for (const h of s.lh) {
    const from: [number, number] = [170, 155];
    const x = lerp(from[0], 215, ease(h.p));
    const y = lerp(from[1], slotY(h.k), ease(h.p));
    g +=
      h.p > 0
        ? chip(
            x,
            y,
            100,
            34,
            h.filled ? "#" + (h.k + 1) : "",
            h.filled ? "box" : "off"
          )
        : "";
  }
  for (const c of s.lc)
    g += chip(
      lerp(26, 243, ease(c.p)),
      lerp(slotY(c.k) + 2, slotY(c.k) + 3, c.p),
      44,
      28,
      "#" + (c.k + 1),
      "bluebox",
      6,
      c.p >= 0.999 ? 0 : 1
    );
  if (s.div > 0)
    for (const k of K)
      g += line(
        205,
        slotY(k) + 45,
        205 + 120 * s.div,
        slotY(k) + 45,
        "wire blue"
      );
  for (const c of s.rc)
    g += chip(
      lerp(366, 563, ease(c.p)),
      lerp(slotY(c.k) + 2, slotY(c.k) + 3, c.p),
      44,
      28,
      "#" + (c.k + 1),
      "bluebox",
      6,
      c.p >= 0.999 ? 0 : 1
    );
  for (const h of s.rh)
    g += fade(
      rect(551, slotY(h.k) - 2, 108, h.k < 2 ? 50 : 38, "box", 6) +
        text(605, slotY(h.k) + 21, "#" + (h.k + 1), "b") +
        (h.k < 2
          ? line(559, slotY(h.k) + 40, 651, slotY(h.k) + 40, "wire blue")
          : ""),
      h.p
    );
  return g;
}

const seq = (f: number, k: number) => clamp01(f * 3 - k);
const FULL = K.map(k => ({ k, p: 1, filled: true }));

export const viz: NetViz = {
  title: "만들기·채우기·장식이 항목 컴포저블 하나로",
  label:
    "RecyclerView 에서는 onCreateViewHolder 가 빈 ViewHolder 를 만들고 onBindViewHolder 가 데이터를 채우고 ItemDecoration 이 구분선을 그리지만, LazyColumn 은 데이터가 항목 컴포저블 하나로 들어가 한 번에 그려진다",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const s1 = tween(9, f =>
      draw({
        ...base,
        lbl: "onCreateViewHolder",
        lh: K.map(k => ({ k, p: seq(f, k), filled: false })),
      })
    );
    const s2 = tween(9, f =>
      draw({
        ...base,
        lbl: "onBindViewHolder",
        lh: K.map(k => ({ k, p: 1, filled: seq(f, k) >= 0.999 })),
        lc: K.map(k => ({ k, p: seq(f, k) })),
      })
    );
    const left: St = { ...base, lh: FULL, lc: K.map(k => ({ k, p: 1 })) };
    const s3 = tween(6, f => draw({ ...left, deco: true, div: f }));
    const s4 = tween(9, f =>
      draw({
        ...left,
        div: 1,
        lbl: "",
        lblR: "항목 컴포저블",
        rc: K.map(k => ({ k, p: seq(f, k) })),
        rh: K.map(k => ({ k, p: seq(f, k) >= 0.999 ? 1 : 0 })),
      })
    );
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 140,
      caption,
    });
    return [
      sc(s1, "onCreateViewHolder 는 내용이 빈 ViewHolder 만 만듭니다."),
      sc(s2, "onBindViewHolder 가 데이터를 채우는 별도 단계입니다."),
      sc(s3, "구분선은 ItemDecoration 이 ViewHolder 밖에서 따로 그립니다."),
      sc(
        s4,
        "Compose 에서는 데이터가 항목 컴포저블로 들어가 한 번에 그려지고 구분선도 그 안에 둡니다."
      ),
    ];
  },
};
