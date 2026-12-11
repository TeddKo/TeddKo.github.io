import {
  circle,
  lerp,
  rect,
  text,
  tween,
  moveAlong,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, commit, legendDot, link, tag, type P } from "./gmvrKit.ts";

const MY = 70;
const FY = 180;
const STEP = 100;
export const COMMITS = 4;
const SLOT_X = 548;
const SLOT_DX = 28;

export const POS: Record<string, P> = {
  O: [80, MY],
  D: [180, MY],
  f1: [180, FY],
  f2: [240, FY],
  f3: [300, FY],
  f4: [360, FY],
  M: [260, MY],
  S: [260, MY],
  g1: [260, MY],
  g2: [340, MY],
  g3: [420, MY],
  g4: [500, MY],
};
export const PARENTS: Record<string, string[]> = {
  O: [],
  D: ["O"],
  f1: ["O"],
  f2: ["f1"],
  f3: ["f2"],
  f4: ["f3"],
  M: ["D", "f4"],
  S: ["D"],
  g1: ["D"],
  g2: ["g1"],
  g3: ["g2"],
  g4: ["g3"],
};
const LABEL: Record<string, string> = {
  g1: "f1'",
  g2: "f2'",
  g3: "f3'",
  g4: "f4'",
};

export type Mode = "merge" | "rebase" | "rerere" | "squash";
/** 같은 줄을 COMMITS 개 커밋이 고쳤을 때 직접 풀어야 하는 충돌 횟수. rerere 는 시험 merge 에서 푼 한 번만 센다. */
export function manualConflicts(mode: Mode): number {
  if (mode === "rebase") return COMMITS;
  return 1;
}

type Vis = Record<string, string>;
type Slots = string[];
const BASE: Vis = {
  O: "box",
  D: "box",
  f1: "box",
  f2: "box",
  f3: "box",
  f4: "box",
};
const OLDS: Vis = { ...BASE, f1: "off", f2: "off", f3: "off", f4: "off" };
const slotC = (i: number): P => [SLOT_X + 12 + i * SLOT_DX, 56];
const RECORD: P = [SLOT_X + 54, 104];
const tags = (m: P, f: P) =>
  tag(m[0], m[1] - 40, "main") + tag(f[0], f[1] + 38, "feature");
const TG0 = tags(POS.D, POS.f4);
const slide = (a: P, b: P): P[] =>
  tween(3, t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)] as P);

function G(
  head: string,
  vis: Vis,
  slots: Slots,
  extra = "",
  legend = "",
  record = "",
  tg = TG0
): string {
  let g = text(340, 22, head, "h");
  const ids = Object.keys(vis);
  for (const id of ids)
    for (const p of PARENTS[id])
      if (vis[p])
        g += link(POS[p], POS[id], vis[id] === "off" ? "wire dash" : "wire");
  for (const id of ids) g += commit(POS[id], LABEL[id] ?? id, vis[id]);
  g += text(SLOT_X + 54, 36, "해결한 충돌", "sm mut");
  for (let i = 0; i < COMMITS; i++)
    g += rect(SLOT_X + i * SLOT_DX, 44, 24, 24, slots[i] || "panel", 4);
  g += tg;
  return g + record + extra + legend;
}

const LEG_C =
  legendDot(60, 250, "충돌", "act") + legendDot(150, 250, "옛 커밋", "off");
const LEG_CB = LEG_C + legendDot(250, 250, "자동 적용", "bluebox");
const empty: Slots = ["", "", "", ""];

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const marker = (p: P) => circle(p[0], p[1], 7, "act");
const dotAt = (p: P, cls = "act") => circle(p[0], p[1], 5, cls);
const slotsFill = (n: number, cls: string[]): Slots =>
  empty.map((_, i) => (i < n ? cls[i] : ""));

/** 두 선이 합류 지점 to 로 모이는 프레임들. 커밋은 아직 없다. */
function converge(h: string, from: P[], to: P, t: number, legend: string) {
  return G(
    h,
    BASE,
    empty,
    from.map(f => link(f, to, "wire hot", t * 0.8)).join("") +
      from.map(f => dotAt(along(f, to, t * 0.8))).join(""),
    legend
  );
}

/** 충돌 표시가 to 에서 해결 칸으로 날아가는 프레임들. 마지막은 칸이 찬 상태다. */
function resolve(
  h: string,
  vis: Vis,
  to: P,
  base: string,
  legend: string,
  record = ""
): string[] {
  const st = [G(h, vis, empty, base + marker(to), legend)];
  moveAlong([to, slotC(0)], 3, (x, y) => [x, y] as P).forEach((p, k) =>
    st.push(
      k < 2
        ? G(h, vis, empty, base + marker(p), legend)
        : G(h, vis, slotsFill(1, ["act"]), base, legend, record)
    )
  );
  return st;
}

function mergeScene(): Scene {
  const h = "merge";
  const st: string[] = [];
  tween(4, t => t).forEach(t =>
    st.push(converge(h, [POS.D, POS.f4], POS.M, t, LEG_C))
  );
  const arrive =
    link(POS.D, POS.M, "wire hot", 0.8) + link(POS.f4, POS.M, "wire hot", 0.8);
  st.push(...resolve(h, BASE, POS.M, arrive, LEG_C));
  const withM: Vis = { ...BASE, M: "cmp" };
  slide(POS.D, POS.M).forEach(m =>
    st.push(G(h, withM, slotsFill(1, ["act"]), "", LEG_C, "", tags(m, POS.f4)))
  );
  return sc("양쪽 끝에서 모인 점이 충돌 한 번을 만든 뒤 M 이 생깁니다.", st);
}

function replay(): Scene {
  const head = "rebase";
  const st: string[] = [];
  const vis: Vis = { ...BASE };
  const cls: string[] = [];
  ["g1", "g2", "g3", "g4"].forEach((g, i) => {
    const from = POS["f" + (i + 1)];
    const to = POS[g];
    moveAlong([from, to], 2, (x, y) => [x, y] as P).forEach(p =>
      st.push(
        G(head, vis, slotsFill(i, cls), commit(p, LABEL[g], "cmp"), LEG_C)
      )
    );
    const chip = commit(to, LABEL[g], "cmp");
    const mk: P = [to[0] + 13, to[1] - 13];
    st.push(G(head, vis, slotsFill(i, cls), chip + marker(mk), LEG_C));
    moveAlong([mk, slotC(i)], 3, (x, y) => [x, y] as P).forEach((p, k) => {
      if (k < 2)
        st.push(G(head, vis, slotsFill(i, cls), chip + marker(p), LEG_C));
    });
    vis[g] = "cmp";
    cls.push("act");
    st.push(G(head, vis, slotsFill(i + 1, cls), "", LEG_C));
  });
  slide(POS.f4, POS.g4).forEach(f =>
    st.push(
      G(head, vis, slotsFill(COMMITS, cls), "", LEG_C, "", tags(POS.D, f))
    )
  );
  st.push(
    G(
      head,
      { ...vis, ...OLDS },
      slotsFill(COMMITS, cls),
      "",
      LEG_C,
      "",
      tags(POS.D, POS.g4)
    )
  );
  return sc(
    "f1 에서 f4 까지 다시 얹는 커밋마다 같은 충돌이 다시 나올 수 있습니다.",
    st
  );
}

function rerereScene(): Scene {
  const st: string[] = [];
  const h1 = "rerere: 시험 merge";
  const h2 = "rerere: rebase";
  const rec = tag(RECORD[0], RECORD[1], "해결 기록", "bluebox");
  tween(4, t => t).forEach(t =>
    st.push(converge(h1, [POS.D, POS.f4], POS.M, t, LEG_CB))
  );
  const arrive =
    link(POS.D, POS.M, "wire hot", 0.8) + link(POS.f4, POS.M, "wire hot", 0.8);
  st.push(...resolve(h1, BASE, POS.M, arrive, LEG_CB, rec));
  const one = slotsFill(1, ["act"]);
  st.push(G(h1, { ...BASE, M: "cmp" }, one, "", LEG_CB, rec));
  st.push(G(h1, { ...BASE, M: "off" }, one, "", LEG_CB, rec));
  st.push(G(h1, { ...BASE, M: "off" }, one, "", LEG_CB, rec));
  moveAlong([POS.f1, POS.g1], 2, (x, y) => [x, y] as P).forEach(p =>
    st.push(G(h2, BASE, one, commit(p, "f1'", "cmp"), LEG_CB, rec))
  );
  const chip = commit(POS.g1, "f1'", "cmp");
  const mk: P = [POS.g1[0] + 13, POS.g1[1] - 13];
  st.push(G(h2, BASE, one, chip + marker(mk), LEG_CB, rec));
  const to: P = [POS.g1[0] + 17, POS.g1[1] + 4];
  moveAlong([RECORD, to], 4, (x, y) => [x, y] as P).forEach((p, k) =>
    st.push(
      G(
        h2,
        BASE,
        one,
        chip + (k < 3 ? marker(mk) : "") + dotAt(p, "bluebox"),
        LEG_CB,
        rec
      )
    )
  );
  const done = slotsFill(2, ["act", "bluebox"]);
  st.push(G(h2, { ...BASE, g1: "cmp" }, done, "", LEG_CB, rec));
  return sc(
    "시험 merge 에서 푼 충돌이 기록돼, 나중 rebase 의 같은 충돌에 적용됩니다.",
    st
  );
}

function squashScene(): Scene {
  const h = "squash";
  const st: string[] = [];
  const ids = ["f1", "f2", "f3", "f4"];
  const chips = (t: number) =>
    ids
      .map(k =>
        commit(
          [
            lerp(POS[k][0], POS.S[0] + (ids.indexOf(k) - 1.5) * 6, t),
            lerp(POS[k][1], POS.S[1], t),
          ],
          k,
          "cmp"
        )
      )
      .join("");
  tween(4, t => t).forEach(t => st.push(G(h, BASE, empty, chips(t), LEG_C)));
  const gathered = chips(1);
  const mk: P = [POS.S[0] + 13, MY - 13];
  st.push(G(h, BASE, empty, gathered + marker(mk), LEG_C));
  moveAlong([mk, slotC(0)], 3, (x, y) => [x, y] as P).forEach((p, i) =>
    st.push(
      i < 2
        ? G(h, BASE, empty, gathered + marker(p), LEG_C)
        : G(h, BASE, slotsFill(1, ["act"]), gathered, LEG_C)
    )
  );
  const v: Vis = { ...OLDS, S: "cmp" };
  slide(POS.D, POS.S).forEach(m =>
    st.push(G(h, v, slotsFill(1, ["act"]), "", LEG_C, "", tags(m, POS.f4)))
  );
  return sc("f1 에서 f4 가 한 점 S 로 모인 뒤 충돌이 한 번 나옵니다.", st);
}

export const viz: NetViz = {
  title: "같은 줄을 여러 커밋이 고쳤을 때 충돌을 푸는 횟수 (예시)",
  label:
    "같은 줄을 고친 feature 커밋 여러 개가 있을 때 merge 는 충돌을 한 번에 보이고, rebase 는 커밋마다 다시 만날 수 있으며, rerere 는 시험 merge 에서 푼 충돌을 나중 rebase 의 같은 충돌에 자동 적용하고, squash 는 한 번만 푸는 과정",
  W: 680,
  H: 266,
  scenes: () => [mergeScene(), replay(), rerereScene(), squashScene()],
};
