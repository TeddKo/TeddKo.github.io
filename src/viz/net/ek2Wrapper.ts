import {
  circle,
  line,
  lerp,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const SITES = 4;

/** 라이브러리가 바뀔 때 고칠 곳: 래퍼가 있으면 래퍼 한 곳, 없으면 호출부마다. */
export const fixes = (wrapped: boolean) => (wrapped ? 1 : SITES);

type Pt = [number, number];
const sy = (i: number) => 30 + i * 50;
const SITE = { x: 24, w: 110, h: 36 };
const WRAP = { x: 290, y: 85, w: 110, h: 80 };
const LIB = { x: 520, y: 85, w: 130, h: 80 };

const sc = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 150,
  caption,
});

function along(p: Pt[], u: number): Pt {
  const len = p
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  let d = u * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const t = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(p[k][0], p[k + 1][0], t), lerp(p[k][1], p[k + 1][1], t)];
}

type Opt = {
  wrapped: boolean;
  sites?: string[];
  wrap?: string;
  note?: string;
  lib?: string;
  libName?: string;
  count?: number;
};

function layout(o: Opt): string {
  const sites = o.sites ?? [];
  let g = "";
  for (let i = 0; i < SITES; i++) {
    g += line(
      SITE.x + SITE.w,
      sy(i) + 18,
      o.wrapped ? WRAP.x : LIB.x,
      125,
      "wire faint"
    );
    g +=
      rect(SITE.x, sy(i), SITE.w, SITE.h, sites[i] ?? "box") +
      text(
        SITE.x + SITE.w / 2,
        sy(i) + 23,
        "호출부 " + (i + 1),
        sites[i] === "act" ? "b inv" : "b"
      );
  }
  if (o.wrapped) {
    g += line(WRAP.x + WRAP.w, 125, LIB.x, 125, "wire faint");
    g +=
      rect(WRAP.x, WRAP.y, WRAP.w, WRAP.h, o.wrap ?? "box") +
      text(
        WRAP.x + WRAP.w / 2,
        WRAP.y + 20,
        "래퍼",
        o.wrap === "act" ? "h inv" : "h"
      );
    if (o.note) g += text(WRAP.x + WRAP.w / 2, WRAP.y + 68, o.note, "sm b hot");
  }
  g +=
    rect(LIB.x, LIB.y, LIB.w, LIB.h, o.lib ?? "box") +
    text(
      LIB.x + LIB.w / 2,
      LIB.y + 34,
      "라이브러리",
      o.lib === "act" ? "h inv" : "h"
    ) +
    text(
      LIB.x + LIB.w / 2,
      LIB.y + 58,
      o.libName ?? "A",
      o.lib === "act" ? "b inv" : "b"
    );
  if (o.count !== undefined) g += text(585, 205, "고친 곳 " + o.count, "h");
  return g;
}

/** 호출 점이 호출부에서 출발해 차례로 래퍼를 지나 라이브러리로 들어간다. */
function flow(o: Opt, n: number, recolor: boolean): string[] {
  const out: string[] = [];
  for (let k = 1; k <= n; k++) {
    let g = layout(o);
    for (let i = 0; i < SITES; i++) {
      const u = (k - i) / (n - SITES + 1);
      if (u <= 0 || u >= 1) continue;
      const path: Pt[] = o.wrapped
        ? [
            [SITE.x + SITE.w, sy(i) + 18],
            [WRAP.x, 125],
            [WRAP.x + WRAP.w, 125],
            [LIB.x, 125],
          ]
        : [
            [SITE.x + SITE.w, sy(i) + 18],
            [LIB.x, 125],
          ];
      const [x, y] = along(path, u);
      g += circle(x, y, 7, recolor && x > WRAP.x + WRAP.w ? "bluebox" : "act");
    }
    out.push(g);
  }
  out.push(layout(o));
  return out;
}

export const viz: NetViz = {
  title: "외부 라이브러리를 래퍼로 감싸면 변경이 한 곳에 갇힌다",
  label:
    "호출부 네 곳이 래퍼를 거쳐 라이브러리를 호출하고, 라이브러리가 바뀌면 래퍼 한 곳만 고치지만 래퍼가 없으면 호출부 네 곳을 고치는 애니메이션",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const w: Opt = { wrapped: true };
    const call = flow(w, 8, false);
    const extra = flow({ wrapped: true, note: "예외·로깅 흡수" }, 8, true);
    const change: string[] = [
      layout({ ...w, lib: "act", libName: "A" }),
      layout({ ...w, lib: "act", libName: "B" }),
      layout({ ...w, lib: "act", libName: "B", wrap: "act", count: 0 }),
      layout({
        ...w,
        lib: "cmp",
        libName: "B",
        wrap: "cmp",
        count: fixes(true),
      }),
      ...flow(
        { ...w, libName: "B", wrap: "cmp", count: fixes(true) },
        8,
        false
      ),
    ];
    const d: Opt = { wrapped: false };
    const direct: string[] = [
      layout({ ...d, lib: "act", libName: "A", count: 0 }),
      layout({ ...d, lib: "act", libName: "B", count: 0 }),
    ];
    for (let k = 0; k < SITES; k++) {
      const sites = (cur: string) =>
        Array.from({ length: SITES }, (_, i) =>
          i < k ? "cmp" : i === k ? cur : "box"
        );
      const back: Pt[] = [
        [LIB.x, 125],
        [SITE.x + SITE.w, sy(k) + 18],
      ];
      for (let s = 1; s <= 3; s++) {
        const [x, y] = along(back, s / 3);
        direct.push(
          layout({
            ...d,
            lib: "act",
            libName: "B",
            count: k,
            sites: sites("box"),
          }) + circle(x, y, 7, "bluebox")
        );
      }
      direct.push(
        layout({
          ...d,
          lib: "act",
          libName: "B",
          count: k,
          sites: sites("act"),
        })
      );
    }
    direct.push(
      layout({
        ...d,
        lib: "cmp",
        libName: "B",
        count: fixes(false),
        sites: Array(SITES).fill("cmp"),
      })
    );
    return [
      sc(call, "호출부는 래퍼만 부르고 래퍼가 라이브러리를 호출합니다."),
      sc(
        extra,
        "라이브러리에 없는 동작은 래퍼에서 덧붙이거나 바꿀 수 있습니다."
      ),
      sc(
        change,
        "라이브러리가 바뀌어도 고치는 곳은 래퍼 하나이고 호출부는 그대로 동작합니다."
      ),
      sc(
        direct,
        "래퍼 없이 직접 호출하면 같은 변경을 호출부마다 고쳐야 합니다."
      ),
    ];
  },
};
