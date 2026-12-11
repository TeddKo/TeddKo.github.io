import { circle, line, lerp, rect, text, type NetViz } from "./svg.ts";
import { EDGES, LANES, LANE_NAMES, NODES, TAGS } from "../git/gitflowFrames.ts";
import {
  Board,
  laneLabel,
  laneLine,
  node,
  poly,
  refChip,
  sceneOf,
  tagChip,
  tip,
  token,
  upto,
  type P,
  type Parts,
} from "./gflCommon.ts";

const X0 = 128;
const X1 = 668;
const px = (x: number) => 150 + x * 46;
const py = (lane: (typeof LANES)[number]) => 50 + LANES.indexOf(lane) * 50;
const pos = (id: string): P => {
  const n = NODES.find(n => n.id === id)!;
  return [px(n.x), py(n.lane)];
};
const isMerge = (id: string) => EDGES.some(e => e.merge && e.to === id);
export const MERGE_TARGETS = NODES.filter(n => isMerge(n.id)).map(n => n.id);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** step 단계에 새로 생기는 선, 점, 태그. i 는 0~7 진행 칸, dim 은 first-parent 강조 때 흐리게. */
function stepParts(step: number, i: number, dim = false): Parts {
  const grow = clamp(i / 4);
  const pop = clamp((i - 4) / 2);
  const tg = clamp((i - 4) / 3);
  const es = EDGES.filter(e => e.step === step);
  const lines = es
    .map(e =>
      poly(
        upto([pos(e.from), pos(e.to)], grow),
        dim && !(e.from[0] === "m" && e.to[0] === "m")
          ? "wire faint"
          : e.merge
            ? "wire dash"
            : "wire ink"
      )
    )
    .join("");
  const nodes = NODES.filter(n => n.step === step)
    .map(n => {
      const p = pos(n.id);
      if (dim && n.lane !== "main")
        return isMerge(n.id)
          ? rect(p[0] - 8, p[1] - 8, 16, 16, "off", 3)
          : circle(p[0], p[1], 8, "off");
      return node(p[0], p[1], isMerge(n.id) ? "m" : "c", pop);
    })
    .join("");
  const tok = es
    .filter(e => e.merge && grow < 1 && !dim)
    .map(e => token(...tip([pos(e.from), pos(e.to)], grow)))
    .join("");
  const tags = TAGS.filter(t => t.step === step)
    .map(t => tagChip(...pos(t.node), t.name, tg))
    .join("");
  return { lines, nodes, chips: tok + tags };
}

/** develop 이름표가 앉는 커밋과 그 커밋이 생기는 단계. 처음에는 main 의 첫 커밋에서 출발한다. */
const DEV_TIPS: { id: string; step: number }[] = [
  { id: "m0", step: 0 },
  { id: "d0", step: 1 },
  { id: "d1", step: 3 },
  { id: "d2", step: 7 },
  { id: "d3", step: 10 },
];
const chipPos = (id: string): P => {
  const p = pos(id);
  return [p[0] - 36, p[1] - 22];
};
/** step 단계의 i 칸에서 develop 이름표 위치. 새 커밋이 생기는 단계에서는 간선이 자라는 만큼 옮겨 간다. */
function devChip(step: number, i: number): Parts {
  let k = 0;
  DEV_TIPS.forEach((d, j) => {
    if (d.step <= step) k = j;
  });
  const to = chipPos(DEV_TIPS[k].id);
  let p = to;
  if (k > 0 && DEV_TIPS[k].step === step) {
    const from = chipPos(DEV_TIPS[k - 1].id);
    const f = clamp(i / 4);
    p = [lerp(from[0], to[0], f), lerp(from[1], to[1], f)];
  }
  return { chips: refChip(...p, "develop") };
}

const base =
  circle(138, 285, 7, "box") +
  text(150, 289, "커밋", "sm mut", "start") +
  rect(208, 278, 14, 14, "box", 3) +
  text(228, 289, "merge 커밋", "sm mut", "start") +
  line(318, 285, 342, 285, "wire dash") +
  text(348, 289, "합쳐지는 선", "sm mut", "start") +
  circle(448, 285, 5, "act") +
  text(458, 289, "합쳐지는 변경", "sm mut", "start") +
  rect(560, 278, 36, 16, "box", 4) +
  text(602, 289, "이름표", "sm mut", "start");

const GROUPS = [[1], [2, 3], [4, 5], [6, 7], [8, 9, 10]];
const CAPS = [
  "develop 이름표가 main 의 첫 커밋에서 출발해, develop 의 첫 커밋이 생기면 그리로 옮겨 갑니다.",
  "develop 에서 feature/login 이 갈라져 커밋 둘을 쌓고 --no-ff 로 돌아옵니다.",
  "develop 에서 release/1.0 이 갈라져 마무리 커밋을 쌓습니다.",
  "release/1.0 이 main 에 합쳐져 v1.0 태그가 붙고 develop 에도 합쳐집니다.",
  "main 에서 hotfix/1.0.1 이 갈라져 v1.0.1 태그와 함께 main 에, 그리고 develop 에 합쳐집니다.",
];

export const viz: NetViz = {
  title: "Git Flow 한 사이클의 브랜치 흐름",
  label:
    "main 에서 develop, feature/login, release/1.0 을 거쳐 v1.0 을 내고 hotfix/1.0.1 로 v1.0.1 을 내며 develop 에도 합치는 한 사이클",
  W: 680,
  H: 300,
  scenes() {
    const b = new Board(base);
    b.set("lab", {
      chips: LANES.map(l => laneLabel(py(l), LANE_NAMES[l])).join(""),
    });
    b.set("lane", { lines: LANES.map(l => laneLine(py(l), X0, X1)).join("") });
    b.set("st-0", stepParts(0, 7));
    b.set("ref", devChip(0, 7));
    const out = GROUPS.map((g, k) => {
      const frames = g.flatMap(s =>
        b.play(7, (_p, i) => ({
          ["st-" + s]: stepParts(s, i),
          ref: devChip(s, i),
        }))
      );
      return sceneOf(CAPS[k], frames);
    });
    const main: P[] = ["m0", "m1", "m2"].map(pos);
    const last = b.play(10, (_p, i) => {
      const r: Record<string, Parts | null> = {};
      for (let s = 0; s <= 10; s++) r["st-" + s] = stepParts(s, 7, true);
      r["st-0"] = stepParts(0, 7);
      const f = clamp((i - 1) / 8);
      r.hp = {
        lines: poly(upto(main, f), "wire blue"),
        chips:
          i >= 1
            ? text(
                X0,
                20,
                "git log --first-parent main",
                "sm b blue mono",
                "start"
              )
            : "",
      };
      return r;
    });
    out.push(
      sceneOf("main 줄만 따라가면 v1.0, v1.0.1 태그로 이어집니다.", last)
    );
    out.forEach(x => (x.stepMs = 45));
    return out;
  },
};
