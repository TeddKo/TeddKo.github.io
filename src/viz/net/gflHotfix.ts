import { circle, rect, text, lerp, type NetViz } from "./svg.ts";
import {
  Board,
  laneLabel,
  laneLine,
  node,
  poly,
  sceneOf,
  tagChip,
  tip,
  upto,
  type P,
  type Parts,
} from "./gflCommon.ts";

const PW = 325;
const PX = [10, 345];
const PY = 30;
const PH = 220;
const YM = 95;
const YH = 140;
const YD = 200;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const at = (px: number, x: number, y: number): P => [px + x, y];

const lab = (px: number, y: number, s: string, cls = "b") =>
  text(px + 8, y + 4, s, cls, "start");
const frame = (px: number, title: string) =>
  rect(px, PY, PW, PH, "panel", 8) + text(px + PW / 2, PY + 22, title, "h");
const fix = (x: number, y: number) => circle(x, y, 5, "act");
const ring = (p: P) => circle(p[0], p[1], 13, "wire hot");

const base =
  frame(PX[0], "develop 에서 땀") +
  frame(PX[1], "main 에서 땀") +
  circle(138, 272, 7, "box") +
  text(150, 276, "커밋", "sm mut", "start") +
  circle(206, 272, 7, "cmp") +
  text(218, 276, "버그 있는 v1.0", "sm mut", "start") +
  circle(330, 272, 7, "bluebox") +
  text(342, 276, "출시 전 기능", "sm mut", "start") +
  rect(436, 265, 14, 14, "box", 3) +
  text(456, 276, "merge 커밋", "sm mut", "start") +
  circle(138, 292, 5, "act") +
  text(150, 296, "합쳐지는 변경", "sm mut", "start") +
  circle(262, 292, 8, "wire hot") +
  text(276, 296, "main 에 포함된 커밋", "sm mut", "start");

type G = {
  px: number;
  m1: P;
  d1: P;
  u1: P;
  u2: P;
  h: P;
  mm: P;
  md?: P;
};
const L: G = {
  px: PX[0],
  m1: at(PX[0], 120, YM),
  d1: at(PX[0], 120, YD),
  u1: at(PX[0], 165, YD),
  u2: at(PX[0], 210, YD),
  h: at(PX[0], 260, YH),
  mm: at(PX[0], 300, YM),
};
const R: G = {
  px: PX[1],
  m1: at(PX[1], 120, YM),
  d1: at(PX[1], 120, YD),
  u1: at(PX[1], 165, YD),
  u2: at(PX[1], 210, YD),
  h: at(PX[1], 180, YH),
  mm: at(PX[1], 250, YM),
  md: at(PX[1], 290, YD),
};

const T = [L, R];

/** 왼쪽 그림의 부모 간선(자식 → 부모). */
const PARENTS: Record<string, string[]> = {
  mm: ["m1", "h"],
  h: ["u2"],
  u2: ["u1"],
  u1: ["d1"],
};
const ancestors = (id: string, seen = new Set<string>()): Set<string> => {
  for (const p of PARENTS[id] ?? [])
    if (!seen.has(p)) {
      seen.add(p);
      ancestors(p, seen);
    }
  return seen;
};
/** 왼쪽 merge 커밋 mm 하나만 main 줄에 새로 생기고, 그 조상으로 출시 전 기능 커밋 u1, u2 가 들어온다. */
export const LEFT_MERGE = {
  newMainCommits: Object.keys(PARENTS).filter(k => k === "mm").length,
  unreleasedInAncestors: ["u1", "u2"].filter(u => ancestors("mm").has(u))
    .length,
};

export const viz: NetViz = {
  title: "hotfix 를 main 에서 따는 이유",
  label:
    "develop 끝에서 딴 hotfix 는 출시 전 기능 커밋을 main 으로 끌고 가고, main 에서 딴 hotfix 는 수정만 main 과 develop 에 합쳐지는 과정",
  W: 680,
  H: 302,
  scenes() {
    const b = new Board(base);
    const out = [];
    for (const g of T) {
      b.set("lab-" + g.px, {
        chips: lab(g.px, YM, "main") + lab(g.px, YD, "develop"),
      });
      b.set("lane-" + g.px, {
        lines:
          laneLine(YM, g.px + 100, g.m1[0], "wire ink") +
          laneLine(YD, g.px + 100, g.d1[0], "wire ink"),
        nodes: node(...g.m1, "bug") + node(...g.d1),
      });
    }
    let s = b.play(9, (_p, i) => {
      const f = clamp(i / 6);
      const r: Record<string, Parts> = {};
      for (const g of T)
        r["dev-" + g.px] = {
          lines: poly(upto([g.d1, g.u1, g.u2], f)),
          nodes:
            (f >= 0.5 ? node(...g.u1, "n") : "") +
            node(...g.u2, "n", clamp((i - 6) / 3)),
        };
      return r;
    });
    out.push(
      sceneOf(
        "v1.0 에 버그가 나왔고 develop 에는 출시 전 기능 커밋이 쌓여 있습니다.",
        s
      )
    );

    for (const g of T)
      b.set("lab-h-" + g.px, { chips: lab(g.px, YH, "hotfix/1.0.1") });
    for (const g of T)
      b.set("lane-h-" + g.px, { lines: laneLine(YH, g.px + 100, g.px + 318) });
    s = b.play(10, (_p, i) => {
      const f = clamp(i / 7);
      const pop = clamp((i - 7) / 3);
      const r: Record<string, Parts> = {};
      for (const [g, from] of [
        [L, L.u2],
        [R, R.m1],
      ] as [G, P][])
        r["h-" + g.px] = {
          lines: poly(upto([from, g.h], f), "wire blue"),
          nodes: node(...g.h, "c", pop),
        };
      return r;
    });
    out.push(
      sceneOf(
        "왼쪽은 develop 끝에서, 오른쪽은 main 의 v1.0 에서 hotfix/1.0.1 을 땁니다.",
        s
      )
    );

    s = b.play(18, (_p, i) => {
      const f = clamp(i / 8);
      const pop = clamp((i - 8) / 2);
      const tg = clamp((i - 10) / 4);
      const toL: P[] = [L.h, L.mm];
      const toR: P[] = [R.h, R.mm];
      const halo = [L.h, L.u2, L.u1]
        .filter((_, k) => i >= 10 + 2 * k)
        .map(ring)
        .join("");
      return {
        "m-0": {
          lines:
            poly(upto([L.m1, L.mm], f)) +
            poly(upto(toL, f), "wire dash") +
            halo,
          nodes: node(...L.mm, "m", pop),
          chips: f < 1 ? fix(...tip(toL, f)) : "",
        },
        "m-1": {
          lines: poly(upto([R.m1, R.mm], f)) + poly(upto(toR, f), "wire dash"),
          nodes: node(...R.mm, "m", pop),
          chips:
            (f < 1 ? fix(...tip(toR, f)) : "") +
            tagChip(R.mm[0], R.mm[1], "v1.0.1", tg),
        },
        "n-0": {
          chips:
            i >= 15
              ? text(L.px + 172, 238, "출시 전 기능이 main 으로", "sm b")
              : "",
        },
      };
    });
    out.push(
      sceneOf(
        "왼쪽은 merge 커밋 하나가 생기며 출시 전 기능 커밋 둘이 main 에 포함되고, 오른쪽 main 에는 수정 커밋만 들어갑니다.",
        s
      )
    );

    s = b.play(11, (_p, i) => {
      const f = clamp(i / 8);
      const toD: P[] = [R.h, R.md!];
      return {
        "d-1": {
          lines: poly(upto([R.u2, R.md!], f)) + poly(upto(toD, f), "wire dash"),
          nodes: node(...R.md!, "m", clamp((i - 8) / 3)),
          chips: f < 1 ? fix(...tip(toD, f)) : "",
        },
      };
    });
    out.push(sceneOf("오른쪽 수정은 develop 에도 합쳐집니다.", s));

    const b2 = new Board(
      circle(138, 272, 7, "box") +
        text(150, 276, "커밋", "sm mut", "start") +
        circle(206, 272, 7, "cmp") +
        text(218, 276, "버그 있는 v1.0", "sm mut", "start") +
        rect(340, 265, 14, 14, "box", 3) +
        text(360, 276, "merge 커밋", "sm mut", "start") +
        circle(462, 272, 5, "act") +
        text(472, 276, "합쳐지는 변경", "sm mut", "start")
    );
    const Y = { m: 40, h: 100, r: 160, d: 220 };
    const m1: P = [160, Y.m];
    const d1: P = [160, Y.d];
    const r1: P = [250, Y.r];
    const r2: P = [320, Y.r];
    const h: P = [240, Y.h];
    const mm: P = [340, Y.m];
    const mr: P = [400, Y.r];
    const r3: P = [460, Y.r];
    const md: P = [540, Y.d];
    b2.set("lab", {
      chips:
        laneLabel(Y.m, "main") +
        laneLabel(Y.h, "hotfix/1.0.1") +
        laneLabel(Y.r, "다음 release") +
        laneLabel(Y.d, "develop"),
    });
    b2.set("lane", {
      lines:
        laneLine(Y.h, 128, 668) +
        laneLine(Y.r, 128, 668) +
        laneLine(Y.m, 128, m1[0], "wire ink") +
        laneLine(Y.d, 128, d1[0], "wire ink") +
        poly([d1, r1, r2], "wire blue"),
      nodes: node(...m1, "bug") + node(...d1) + node(...r1) + node(...r2),
    });
    const rel: P[] = [r2, mr];
    const toRel: P[] = [h, mr];
    const toDev: P[] = [mr, r3, md];
    const s5 = b2.play(24, (_p, i) => {
      const a = clamp(i / 6);
      const bb = clamp((i - 6) / 6);
      const c = clamp((i - 12) / 6);
      const d = clamp((i - 18) / 6);
      return {
        h: {
          lines: poly(upto([m1, h], a), "wire blue"),
          nodes: node(...h, "c", clamp((a - 0.6) / 0.4)),
        },
        m: {
          lines:
            poly(upto([m1, mm], bb)) + poly(upto([h, mm], bb), "wire dash"),
          nodes: node(...mm, "m", clamp((bb - 0.6) / 0.4)),
          chips: tagChip(mm[0], mm[1], "v1.0.1", clamp((bb - 0.8) / 0.2)),
        },
        r: {
          lines:
            poly(upto(rel, c), "wire blue") + poly(upto(toRel, c), "wire dash"),
          nodes: node(...mr, "m", clamp((c - 0.6) / 0.4)),
          chips: c > 0 && c < 1 ? fix(...tip(toRel, c)) : "",
        },
        d: {
          lines:
            poly(upto([d1, md], d)) +
            poly(upto([mr, r3], clamp(d / 0.4)), "wire blue") +
            (d > 0.4
              ? poly(upto([r3, md], clamp((d - 0.4) / 0.6)), "wire dash")
              : ""),
          nodes:
            (d >= 0.4 ? node(...r3) : "") +
            node(...md, "m", clamp((d - 0.8) / 0.2)),
          chips: d > 0 && d < 1 ? fix(...tip(toDev, d)) : "",
        },
      };
    });
    out.push(
      sceneOf(
        "다음 버전 release 가 열려 있으면 hotfix 는 develop 이 아니라 그 release 에 합쳐집니다.",
        s5
      )
    );
    out.forEach(x => (x.stepMs = 65));
    return out;
  },
};
