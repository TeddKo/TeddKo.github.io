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
const FY = 180;

/** 노드 위치와 부모. 결과 커밋(M, A', B', S)의 부모 수가 그림의 선 수가 된다. */
export const POS: Record<string, P> = {
  O: [80, MY],
  C: [180, MY],
  D: [280, MY],
  A: [180, FY],
  B: [280, FY],
  M: [380, MY],
  "A'": [380, MY],
  "B'": [480, MY],
  S: [380, MY],
};
export const PARENTS: Record<string, string[]> = {
  O: [],
  C: ["O"],
  D: ["C"],
  A: ["O"],
  B: ["A"],
  M: ["D", "B"],
  "A'": ["D"],
  "B'": ["A'"],
  S: ["D"],
};

type Vis = Record<string, string>;
const BASE: Vis = { O: "box", C: "box", D: "box", A: "box", B: "box" };
const STEP = 120;

const mainTag = (x: number) => tag(x, MY - 40, "main");
const featTag = (x: number, y = FY + 38) => tag(x, y, "feature");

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
      if (ids.has(p))
        g += link(
          POS[p],
          POS[id],
          vis[id] === "off" ? "wire dash" : "wire",
          grow[id] ?? 1
        );
  for (const id of Object.keys(vis)) g += commit(POS[id], id, vis[id]);
  return g + extra + tags + legend;
}

const LEG_NEW = legendDot(430, 242, "새 커밋", "cmp");
const LEG_BOTH = LEG_NEW + legendDot(520, 242, "옛 커밋", "off");

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const TAGS0 = mainTag(280) + featTag(280);

function start(): Scene {
  const st: string[] = [];
  const h = "시작";
  const vis: Vis = { O: "box" };
  st.push(G(h, { ...vis }, mainTag(80)));
  const step = (id: string, from: number, to: number, feat: boolean) => {
    const tagsAt = (x: number) =>
      feat
        ? mainTag(280) + featTag(x)
        : mainTag(x) + (vis.A ? featTag(180) : "");
    st.push(G(h, { ...vis }, tagsAt(from), "", { [id]: 0.55 }));
    vis[id] = "box";
    st.push(G(h, { ...vis }, tagsAt(lerp(from, to, 0.5))));
    st.push(G(h, { ...vis }, tagsAt(to)));
  };
  step("C", 80, 180, false);
  step("D", 180, 280, false);
  st.push(G(h, { ...vis }, mainTag(280), "", { A: 0.55 }));
  vis.A = "box";
  st.push(G(h, { ...vis }, mainTag(280) + featTag(180)));
  step("B", 180, 280, true);
  st.push(G(h, vis, TAGS0));
  return sc(
    "feature 는 O 에서 갈라졌고 main 에는 C, D 가 쌓인 상태입니다.",
    st
  );
}

function merge(): Scene {
  const st: string[] = [];
  const dots = (t: number) =>
    [POS.D, POS.B]
      .map(a => {
        const p = along(a, POS.M, t);
        return circle(p[0], p[1], 5, "act");
      })
      .join("");
  tween(3, t => t).forEach(t =>
    st.push(
      G("merge", BASE, TAGS0, dots(t * 0.8)) +
        link(POS.D, POS.M, "wire hot", t * 0.8) +
        link(POS.B, POS.M, "wire hot", t * 0.8)
    )
  );
  const withM: Vis = { ...BASE, M: "cmp" };
  st.push(G("merge", withM, TAGS0, "", {}, LEG_NEW));
  tween(4, t => t).forEach(t =>
    st.push(
      G(
        "merge",
        withM,
        mainTag(lerp(280, 380, t)) + featTag(280),
        "",
        {},
        LEG_NEW
      )
    )
  );
  st.push(
    G(
      "merge",
      withM,
      mainTag(380) +
        featTag(280) +
        text(404, MY + 40, "부모 둘", "sm mut", "start") +
        text(318, FY + 4, "A, B 그대로", "sm mut", "start"),
      "",
      {},
      LEG_NEW
    )
  );
  return sc(
    "두 줄이 만나는 새 커밋 M 이 생기고 main 이 M 으로 옮겨 갑니다.",
    st
  );
}

function rebaseScene(): Scene {
  const st: string[] = [];
  const head = "rebase";
  const A2 = { ...BASE };
  moveAlong([POS.A, POS["A'"]], 3, (x, y) => [x, y] as P).forEach(p =>
    st.push(G(head, A2, TAGS0, commit(p, "A", "cmp"), {}, LEG_NEW))
  );
  const v1: Vis = { ...BASE, "A'": "cmp" };
  st.push(G(head, v1, TAGS0, "", {}, LEG_NEW));
  moveAlong([POS.B, POS["B'"]], 3, (x, y) => [x, y] as P).forEach(p =>
    st.push(G(head, v1, TAGS0, commit(p, "B", "cmp"), {}, LEG_NEW))
  );
  const v2: Vis = {
    O: "box",
    C: "box",
    D: "box",
    A: "box",
    B: "box",
    "A'": "cmp",
    "B'": "cmp",
  };
  st.push(G(head, v2, TAGS0, "", {}, LEG_NEW));
  const path: P[] = [
    [280, FY + 38],
    [480, FY + 38],
    [480, MY + 40],
  ];
  moveAlong(path, 4, (x, y) => [x, y] as P).forEach(p =>
    st.push(G(head, v2, mainTag(280) + featTag(p[0], p[1]), "", {}, LEG_NEW))
  );
  const v3: Vis = { ...v2, A: "off", B: "off" };
  st.push(G(head, v3, mainTag(280) + featTag(480, MY + 40), "", {}, LEG_BOTH));
  st.push(
    G(
      head,
      v3,
      mainTag(280) +
        featTag(480, MY + 40) +
        text(320, FY + 4, "reflog 에만 남음", "sm mut", "start"),
      "",
      {},
      LEG_BOTH
    )
  );
  return sc(
    "A, B 가 D 위에 새 커밋 A', B' 로 다시 만들어지고 옛 커밋은 점선으로 남습니다.",
    st
  );
}

const AFTER: Vis = {
  O: "box",
  C: "box",
  D: "box",
  A: "off",
  B: "off",
  "A'": "cmp",
  "B'": "cmp",
};

function ff(): Scene {
  const st: string[] = [];
  const f = (x: number) =>
    G(
      "fast-forward",
      AFTER,
      mainTag(x) +
        featTag(480, MY + 40) +
        text(320, FY + 4, "reflog 에만 남음", "sm mut", "start"),
      "",
      {},
      LEG_BOTH
    );
  st.push(f(280));
  tween(4, t => t).forEach(t => st.push(f(lerp(280, 480, t))));
  return sc("main 이 가리키는 곳이 D 에서 B' 로 앞당겨집니다.", st);
}

function squash(): Scene {
  const st: string[] = [];
  const head = "squash merge";
  const A3 = (p: P, q: P) => commit(p, "A", "cmp") + commit(q, "B", "cmp");
  moveAlong([POS.A, [370, MY]], 4, (x, y) => [x, y] as P).forEach((p, i) => {
    const q = moveAlong([POS.B, [390, MY]], 4, (x, y) => [x, y] as P)[i];
    st.push(G(head, BASE, TAGS0, A3(p, q), {}, LEG_NEW));
  });
  const v1: Vis = { ...BASE, S: "cmp" };
  st.push(G(head, v1, TAGS0, "", {}, LEG_NEW));
  const v2: Vis = { ...v1, A: "off", B: "off" };
  st.push(G(head, v2, TAGS0, "", {}, LEG_BOTH));
  tween(3, t => t).forEach(t =>
    st.push(
      G(head, v2, mainTag(lerp(280, 380, t)) + featTag(280), "", {}, LEG_BOTH)
    )
  );
  st.push(
    G(
      head,
      v2,
      mainTag(380) +
        featTag(280) +
        text(320, FY + 4, "main 의 조상 아님", "sm mut", "start"),
      "",
      {},
      LEG_BOTH
    )
  );
  return sc("A 와 B 의 변경이 한 점 S 로 모여 부모 하나인 커밋이 됩니다.", st);
}

export const viz: NetViz = {
  title: "같은 출발 상태에서 merge, rebase, squash merge 의 결과",
  label:
    "feature 가 O 에서 갈라진 뒤 main 에 C, D 가 쌓인 상태에서 merge 는 부모가 둘인 M 을, rebase 는 A', B' 를, squash merge 는 S 하나를 만드는 과정",
  W: 680,
  H: 250,
  scenes: () => [start(), merge(), rebaseScene(), ff(), squash()],
};
