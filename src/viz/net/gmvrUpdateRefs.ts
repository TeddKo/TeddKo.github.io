import {
  circle,
  lerp,
  line,
  rect,
  text,
  tween,
  moveAlong,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { commit, legendDot, link, tag, type P } from "./gmvrKit.ts";

const MY = 70;
const SY = 180;
const TY = SY + 36;
const STEP = 170;

export const POS: Record<string, P> = {
  M0: [80, MY],
  N: [180, MY],
  a1: [180, SY],
  b1: [280, SY],
  c1: [380, SY],
  a2: [280, MY],
  b2: [380, MY],
  c2: [480, MY],
};
export const PARENTS: Record<string, string[]> = {
  M0: [],
  N: ["M0"],
  a1: ["M0"],
  b1: ["a1"],
  c1: ["b1"],
  a2: ["N"],
  b2: ["a2"],
  c2: ["b2"],
};
const LABEL: Record<string, string> = { a2: "a1'", b2: "b1'", c2: "c1'" };
const BRANCHES = ["a", "b", "c"];
/** 브랜치 a, b, c 가 새 커밋을 가리키는지. plain rebase 는 c 만, --update-refs 는 셋 다. */
export const MOVED = { rebase: ["c"], updateRefs: ["a", "b", "c"] };

type Vis = Record<string, string>;
const OLD: Vis = { M0: "box", N: "box", a1: "box", b1: "box", c1: "box" };
const NEWV: Vis = { ...OLD, a2: "cmp", b2: "cmp", c2: "cmp" };
const GONE: Vis = { ...NEWV, a1: "off", b1: "off", c1: "off" };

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
  for (const id of Object.keys(vis))
    g += commit(POS[id], LABEL[id] ?? id, vis[id]);
  return g + extra + tags + legend;
}

const LEG_NEW = legendDot(430, 250, "새 커밋", "cmp");
const LEG_BOTH = LEG_NEW + legendDot(520, 250, "옛 커밋", "off");

const tagsAt = (pos: Record<string, P>, names = BRANCHES) =>
  names.map(b => tag(pos[b][0], pos[b][1], b)).join("");
const START: Record<string, P> = { a: [180, TY], b: [280, TY], c: [380, TY] };
const END: Record<string, P> = {
  a: [280, MY + 36],
  b: [380, MY + 36],
  c: [480, MY + 36],
};
const MAIN0 = tag(80, MY - 40, "main");
const MAIN1 = tag(180, MY - 40, "main");

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const pts = (a: P, b: P, n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as P);

function stack(): Scene {
  const st: string[] = [];
  const h = "스택 PR";
  st.push(G(h, { M0: "box" }, MAIN0));
  st.push(
    G(h, { M0: "box", a1: "box" }, MAIN0 + tagsAt(START, ["a"])),
    G(
      h,
      { M0: "box", a1: "box", b1: "box" },
      MAIN0 + tagsAt(START, ["a", "b"])
    ),
    G(h, { M0: "box", a1: "box", b1: "box", c1: "box" }, MAIN0 + tagsAt(START))
  );
  [0.4, 0.8].forEach(g =>
    st.push(G(h, OLD, MAIN0 + tagsAt(START), "", { N: g }))
  );
  tween(3, t => t).forEach(t =>
    st.push(
      G(
        h,
        { ...OLD, N: "box" },
        tag(lerp(80, 180, t), MY - 40, "main") + tagsAt(START)
      )
    )
  );
  return sc("main 에 N 이 쌓였고 a, b, c 는 아직 옛 M0 위에 있습니다.", st);
}

function copies(
  head: string,
  tagsFor: (t: number) => string,
  moveTags: string[]
): string[] {
  const st: string[] = [];
  const chips = (t: number) =>
    ["a", "b", "c"]
      .map(k => {
        const from = POS[k + "1"];
        const to = POS[k + "2"];
        return commit(
          [lerp(from[0], to[0], t), lerp(from[1], to[1], t)],
          LABEL[k + "2"],
          "cmp"
        );
      })
      .join("");
  tween(4, t => t).forEach(t =>
    st.push(G(head, OLD, tagsFor(0) + tagsAt(START), chips(t), {}, LEG_NEW))
  );
  st.push(G(head, NEWV, tagsFor(0) + tagsAt(START), "", {}, LEG_NEW));
  st.push(G(head, GONE, tagsFor(0) + tagsAt(START), "", {}, LEG_BOTH));
  tween(4, t => t).forEach(t => {
    const pos: Record<string, P> = { ...START };
    for (const b of moveTags) pos[b] = tagFlight(b, t);
    st.push(G(head, GONE, tagsFor(t) + tagsAt(pos), "", {}, LEG_BOTH));
  });
  return st;
}

function tagFlight(b: string, t: number): P {
  if (b === "c") {
    const path: P[] = [START.c, [END.c[0], START.c[1]], END.c];
    return moveAlong(path, 100, (x, y) => [x, y] as P)[Math.round(t * 100) - 1];
  }
  return [lerp(START[b][0], END[b][0], t), lerp(START[b][1], END[b][1], t)];
}

function plain(): Scene {
  const st = copies("git rebase main", () => MAIN1, MOVED.rebase);
  st.push(
    G(
      "git rebase main",
      GONE,
      MAIN1 +
        tagsAt({ a: START.a, b: START.b, c: END.c }) +
        text(150, SY + 66, "a, b 는 옛 커밋에 그대로", "sm mut", "start"),
      "",
      {},
      LEG_BOTH
    )
  );
  return sc(
    "c 에서 rebase 하면 c 만 새 커밋으로 옮겨 가고 a, b 는 남습니다.",
    st
  );
}

function refs(): Scene {
  const st = copies(
    "rebase -i --update-refs main",
    () => MAIN1,
    MOVED.updateRefs
  );
  st.push(
    G(
      "rebase -i --update-refs main",
      GONE,
      MAIN1 + tagsAt(END),
      "",
      {},
      LEG_BOTH
    )
  );
  return sc("--update-refs 는 a, b, c 를 모두 새 커밋으로 옮겨 줍니다.", st);
}

function push(): Scene {
  const st: string[] = [];
  const h = "브랜치마다 force push";
  const BX = 560;
  const lane: Record<string, number> = { a: 128, b: 142, c: 156 };
  const box = (inside: string) =>
    rect(BX, 104, 110, 74, "panel", 8) +
    text(BX + 55, 122, "origin", "b") +
    inside;
  const dots = (t: number) =>
    BRANCHES.map(b => {
      const path: P[] = [
        [END[b][0], END[b][1] + 12],
        [END[b][0], lane[b]],
        [BX - 4, lane[b]],
      ];
      const p = moveAlong(path, 100, (x, y) => [x, y] as P)[
        Math.round(t * 100) - 1
      ];
      return circle(p[0], p[1], 5, "act");
    }).join("");
  const base = (t: number, inside = "") =>
    G(h, GONE, MAIN1 + tagsAt(END), "", {}, LEG_BOTH) +
    box(inside) +
    (t > 0 ? dots(t) : "");
  tween(6, t => t).forEach(t => st.push(base(t)));
  const mini = BRANCHES.map((b, i) => tag(BX + 22 + i * 33, 158, b)).join("");
  st.push(base(0, mini));
  return sc("옮겨진 브랜치는 각각 원격에 force push 해야 합니다.", st);
}

export const viz: NetViz = {
  title: "스택 PR 을 rebase 하면 a, b 브랜치는 어디에 남을까",
  label:
    "main 에 N 이 쌓인 뒤 c 를 rebase 하면 c 만 새 커밋으로 옮겨 가고, --update-refs 를 쓰면 a, b, c 가 모두 옮겨 가며, 옮긴 브랜치는 각각 원격에 force push 하는 과정",
  W: 680,
  H: 266,
  scenes: () => [stack(), plain(), refs(), push()],
};
