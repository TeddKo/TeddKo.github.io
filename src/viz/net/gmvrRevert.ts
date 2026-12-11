import {
  circle,
  lerp,
  text,
  tween,
  moveAlong,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, commit, legendDot, link, tag, type P } from "./gmvrKit.ts";

const MY = 80;
const FY = 170;
const STEP = 170;

export const POS: Record<string, P> = {
  O: [60, MY],
  C: [150, MY],
  f1: [150, FY],
  f2: [230, FY],
  M: [270, MY],
  R: [370, MY],
  f3: [310, FY],
  M2: [470, MY],
  RR: [570, MY],
};
export const PARENTS: Record<string, string[]> = {
  O: [],
  C: ["O"],
  f1: ["O"],
  f2: ["f1"],
  M: ["C", "f2"],
  R: ["M"],
  f3: ["f2"],
  M2: ["R", "f3"],
  RR: ["M2"],
};
const LABEL: Record<string, string> = { RR: "R'" };

/** id 의 조상 커밋 전부. */
export const ancestors = (id: string): string[] =>
  PARENTS[id].flatMap(p => [p, ...ancestors(p)]);
/** 되돌린 merge M 뒤에 다시 merge 할 때 들어오는 feature 커밋: M 의 조상이 아닌 것만. */
export const REMERGE = ["f1", "f2", "f3"].filter(
  c => !ancestors("M").includes(c)
);

type Vis = Record<string, string>;
const BASE: Vis = { O: "box", C: "box", f1: "box", f2: "box" };
const OUT: Vis = { f1: "off", f2: "off" };

const mainTag = (x: number) => tag(x, MY - 40, "main");
const featTag = (x: number) => tag(x, FY + 38, "feature");

function G(
  head: string,
  vis: Vis,
  tags: string,
  extra = "",
  grow: Record<string, number> = {},
  legend = ""
): string {
  let g = text(340, 22, head, "h");
  const ids = new Set([...Object.keys(vis), ...Object.keys(grow)]);
  for (const id of ids)
    for (const p of PARENTS[id])
      if (ids.has(p)) g += link(POS[p], POS[id], "wire", grow[id] ?? 1);
  for (const id of Object.keys(vis))
    g += commit(POS[id], LABEL[id] ?? id, vis[id]);
  return g + extra + tags + legend;
}

const LEG =
  legendDot(400, 242, "새 커밋", "cmp") +
  legendDot(480, 242, "main 에서 빠진 변경", "off");

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const dotAt = (p: P) => circle(p[0], p[1], 5, "act");
const slide = (a: number, b: number) => tween(3, t => lerp(a, b, t));

function s1(): Scene {
  const h = "merge";
  const st: string[] = [];
  const tg = mainTag(POS.C[0]) + featTag(POS.f2[0]);
  tween(3, t => t).forEach(t =>
    st.push(
      G(h, BASE, tg, "", {}, LEG) +
        link(POS.C, POS.M, "wire hot", t * 0.8) +
        link(POS.f2, POS.M, "wire hot", t * 0.8) +
        dotAt(along(POS.C, POS.M, t * 0.8)) +
        dotAt(along(POS.f2, POS.M, t * 0.8))
    )
  );
  const v: Vis = { ...BASE, M: "cmp" };
  st.push(G(h, v, tg, "", {}, LEG));
  slide(POS.C[0], POS.M[0]).forEach(x =>
    st.push(G(h, v, mainTag(x) + featTag(POS.f2[0]), "", {}, LEG))
  );
  return sc("feature 의 f1, f2 가 merge 커밋 M 으로 main 에 들어옵니다.", st);
}

function s2(): Scene {
  const h = "revert -m 1";
  const st: string[] = [];
  const v0: Vis = { ...BASE, M: "box" };
  const tg = mainTag(POS.M[0]) + featTag(POS.f2[0]);
  [0.4, 0.8].forEach(g => st.push(G(h, v0, tg, "", { R: g }, LEG)));
  const v1: Vis = { ...v0, R: "cmp" };
  st.push(G(h, v1, tg, "", {}, LEG));
  const v2: Vis = { ...v1, ...OUT };
  st.push(G(h, v2, tg, "", {}, LEG));
  slide(POS.M[0], POS.R[0]).forEach(x =>
    st.push(G(h, v2, mainTag(x) + featTag(POS.f2[0]), "", {}, LEG))
  );
  return sc("R 이 M 으로 들어온 f1, f2 의 변경을 main 에서 뺍니다.", st);
}

function s3(): Scene {
  const h = "고친 뒤 다시 merge";
  const st: string[] = [];
  const v0: Vis = { ...BASE, ...OUT, M: "box", R: "box" };
  const tg = mainTag(POS.R[0]) + featTag(POS.f2[0]);
  [0.5, 1].forEach(g => st.push(G(h, v0, tg, "", { f3: g }, LEG)));
  const v1: Vis = { ...v0, f3: "cmp" };
  slide(POS.f2[0], POS.f3[0]).forEach(x =>
    st.push(G(h, v1, mainTag(POS.R[0]) + featTag(x), "", {}, LEG))
  );
  const tg2 = mainTag(POS.R[0]) + featTag(POS.f3[0]);
  tween(3, t => t).forEach(t =>
    st.push(
      G(h, v1, tg2, "", {}, LEG) +
        link(POS.R, POS.M2, "wire hot", t * 0.8) +
        link(POS.f3, POS.M2, "wire hot", t * 0.8) +
        dotAt(along(POS.R, POS.M2, t * 0.8)) +
        dotAt(along(POS.f3, POS.M2, t * 0.8))
    )
  );
  const v2: Vis = { ...v1, M2: "cmp" };
  st.push(G(h, v2, tg2, "", {}, LEG));
  const mark = text(
    POS.M2[0],
    MY + 40,
    `${REMERGE.join(", ")} 만 들어옴`,
    "sm mut"
  );
  slide(POS.R[0], POS.M2[0]).forEach(x =>
    st.push(G(h, v2, mainTag(x) + featTag(POS.f3[0]), mark, {}, LEG))
  );
  return sc(
    "고친 f3 만 M2 로 들어오고 f1, f2 의 변경은 빠진 채로 남습니다.",
    st
  );
}

function s4(): Scene {
  const h = "revert 의 revert";
  const st: string[] = [];
  const v0: Vis = { ...BASE, ...OUT, M: "box", R: "box", f3: "box", M2: "box" };
  const tg = mainTag(POS.M2[0]) + featTag(POS.f3[0]);
  [0.4, 0.8].forEach(g => st.push(G(h, v0, tg, "", { RR: g }, LEG)));
  const v1: Vis = { ...v0, RR: "cmp" };
  st.push(G(h, v1, tg, "", {}, LEG));
  st.push(G(h, { ...v1, f1: "cmp", f2: "cmp" }, tg, "", {}, LEG));
  const v2: Vis = { ...v1, f1: "box", f2: "box" };
  slide(POS.M2[0], POS.RR[0]).forEach(x =>
    st.push(G(h, v2, mainTag(x) + featTag(POS.f3[0]), "", {}, LEG))
  );
  return sc("R' 이 R 을 되돌려 f1, f2 의 변경이 main 에 다시 들어옵니다.", st);
}

export const viz: NetViz = {
  title: "merge 를 revert 한 뒤 같은 브랜치를 다시 merge 하면 (예시)",
  label:
    "feature 를 merge 한 M 을 revert 하면 f1, f2 의 변경이 main 에서 빠지고, feature 를 고쳐 다시 merge 해도 M 의 조상이 아닌 f3 만 들어오며, revert 를 revert 해서 푸는 과정",
  W: 680,
  H: 250,
  scenes: () => [s1(), s2(), s3(), s4()],
};
