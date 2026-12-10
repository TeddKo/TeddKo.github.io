import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Box = [number, number, number, number];
type Node = { id: string; label: string; box: Box; parent?: string };
const NODES: Node[] = [
  { id: "root", label: "Screen", box: [15, 118, 70, 34] },
  { id: "t1", label: "text", box: [125, 40, 85, 34], parent: "root" },
  { id: "c1", label: "column", box: [125, 118, 85, 34], parent: "root" },
  { id: "x1", label: "carousel3d", box: [125, 210, 85, 34], parent: "root" },
  { id: "t2", label: "text", box: [250, 80, 85, 34], parent: "c1" },
  { id: "b1", label: "button", box: [250, 150, 85, 34], parent: "c1" },
  { id: "a1", label: "action", box: [375, 150, 100, 34], parent: "b1" },
];
const at = (id: string) => NODES.find(n => n.id === id)!;
const ctr = (id: string): [number, number] => {
  const b = at(id).box;
  return [b[0] + b[2] / 2, b[1] + b[3] / 2];
};

type Cls = "box" | "cmp" | "off" | "act";
type St = {
  show: string[];
  cls: Record<string, Cls>;
  panel: string[];
  note?: string;
  probe?: [number, number];
  reg?: boolean;
};

const PANEL: [string, Box][] = [
  ["t1", [512, 56, 146, 28]],
  ["c1", [512, 92, 146, 100]],
  ["t2", [524, 118, 122, 24]],
  ["b1", [524, 150, 122, 30]],
];

function draw(head: string, s: St): string {
  let g = text(16, 22, head, "h", "start");
  if (s.reg)
    g +=
      text(250, 26, "등록된 type", "sm mut", "start") +
      ["text", "column", "button"]
        .map(
          (t, i) =>
            rect(320 + i * 50, 12, 46, 20, "cmp", 4) +
            text(343 + i * 50, 26, t, "sm")
        )
        .join("");
  for (const n of NODES) {
    if (!s.show.includes(n.id) || !n.parent || !s.show.includes(n.parent))
      continue;
    const pb = at(n.parent).box;
    g += line(
      pb[0] + pb[2],
      ctr(n.parent)[1],
      n.box[0],
      ctr(n.id)[1],
      "wire faint"
    );
  }
  const shown = NODES.filter(n => s.show.includes(n.id));
  for (const n of shown)
    g += rect(n.box[0], n.box[1], n.box[2], n.box[3], s.cls[n.id] ?? "box", 6);
  if (s.probe) g += circle(s.probe[0], s.probe[1], 6, "act");
  for (const n of shown)
    g += text(n.box[0] + n.box[2] / 2, n.box[1] + 21, n.label, "b");
  g += rect(500, 30, 170, 220, "panel", 10) + text(585, 22, "화면", "b");
  for (const [id, b] of PANEL)
    g +=
      rect(b[0], b[1], b[2], b[3], s.panel.includes(id) ? "cmp" : "soft", 5) +
      text(
        b[0] + b[2] / 2,
        id === "c1" ? b[1] + 14 : b[1] + b[3] / 2 + 4,
        at(id).label,
        "sm" + (id === "c1" ? " mut" : "")
      );
  if (s.note) g += text(585, 222, s.note, "b hot");
  return g;
}

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});

/** order 의 노드를 차례로 지나는 점. 지나간 노드는 cls 로 판정한다. */
function walk(
  order: string[],
  n: number,
  fn: (reached: string[], p: [number, number]) => string
): string[] {
  const pts = order.map((id): [number, number] => {
    const b = at(id).box;
    return [id === "root" ? b[0] + b[2] : b[0] - 6, b[1] + b[3] / 2];
  });
  const seg = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  const end = seg.reduce<number[]>(
    (a, d) => [...a, (a.at(-1) ?? 0) + d / total],
    []
  );
  let i = 0;
  return moveAlong(pts, n, (x, y) => {
    const t = ++i / n;
    const reached = order.filter((_, k) => k === 0 || end[k - 1] <= t + 1e-9);
    return fn(reached, [x, y]);
  });
}

const ALL = ["root", "t1", "c1", "x1", "t2", "b1"];
const ok = (ids: string[]) =>
  Object.fromEntries(ids.map(id => [id, "cmp" as Cls]));
const UNK = text(167, 258, "모르는 type", "sm hot b");

function sceneBuild(): Scene {
  const h = "컴포넌트 트리";
  const steps = ALL.map((_, k) =>
    draw(h, {
      show: ALL.slice(0, k + 1),
      cls: ok(ALL.slice(0, k + 1)),
      panel: [],
    })
  );
  return sc(
    "화면 응답은 화면 아래에 컴포넌트가 달린 트리이고, column 은 자식을 가집니다.",
    steps
  );
}

function sceneDefault(): Scene {
  const h = "기본 다형성";
  const order = ["root", "t1", "c1", "t2", "b1", "x1"];
  const go = walk(
    order,
    6,
    (r, p) =>
      draw(h, {
        show: ALL,
        cls: {
          ...ok(r.filter(i => i !== "x1")),
          ...(r.includes("x1") ? { x1: "off" as Cls } : {}),
        },
        panel: [],
        probe: p,
        reg: true,
      }) + (r.includes("x1") ? UNK : "")
  );
  const dead = (ids: string[], note?: string) =>
    draw(h, {
      show: ALL,
      cls: Object.fromEntries(ids.map(i => [i, "off" as Cls])),
      panel: [],
      reg: true,
      note,
    }) + UNK;
  const fail = [
    dead(["x1", "root"]),
    dead(["x1", "root", "c1", "t1"]),
    dead(ALL, "디코딩 실패"),
  ];
  return sc(
    "기본 방식에서는 등록되지 않은 type 하나가 SerializationException 을 내고 화면 전체의 디코딩이 실패합니다.",
    [...go, ...fail]
  );
}

function sceneContent(): Scene {
  const h = "JsonContentPolymorphicSerializer";
  const order = ["root", "t1", "c1", "t2", "b1", "x1"];
  const go = walk(
    order,
    6,
    (r, p) =>
      draw(h, {
        show: ALL,
        cls: {
          ...ok(r.filter(i => i !== "x1")),
          ...(r.includes("x1") ? { x1: "off" as Cls } : {}),
        },
        panel: [],
        probe: p,
        reg: true,
      }) + (r.includes("x1") ? text(167, 258, "Unknown", "sm hot b") : "")
  );
  const done = (panel: string[]) =>
    draw(h, {
      show: ALL,
      cls: { ...ok(ALL.filter(i => i !== "x1")), x1: "off" },
      panel,
      reg: true,
    }) + text(167, 258, "Unknown", "sm hot b");
  return sc(
    "모르는 type 은 Unknown 이 받아 두고, 화면의 나머지는 그대로 그려집니다.",
    [...go, done(["t1"]), done(["t1", "c1", "t2", "b1"])]
  );
}

const TREE_A = ["root", "t1", "c1", "t2", "b1", "a1"];

function sceneActionFail(): Scene {
  const h = "Action 의 새 type";
  const order = TREE_A;
  const lbl = text(425, 200, "새 type", "sm hot b");
  const go = walk(
    order,
    6,
    (r, p) =>
      draw(h, {
        show: TREE_A,
        cls: {
          ...ok(r.filter(i => i !== "a1")),
          ...(r.includes("a1") ? { a1: "off" as Cls } : {}),
        },
        panel: [],
        probe: p,
      }) + (r.includes("a1") ? lbl : "")
  );
  const dead = (ids: string[], note?: string) =>
    draw(h, {
      show: TREE_A,
      cls: Object.fromEntries(ids.map(i => [i, "off" as Cls])),
      panel: [],
      note,
    }) + lbl;
  const fail = [
    dead(["a1", "b1"]),
    dead(["a1", "b1", "c1"]),
    dead(TREE_A, "디코딩 실패"),
  ];
  return sc(
    "기본 다형성을 쓴 Action 의 새 type 도 예외가 되어, 버튼을 거쳐 화면 전체의 디코딩이 실패합니다.",
    [...go, ...fail]
  );
}

function sceneActionFix(): Scene {
  const h = "Action 에 Unknown";
  const order = TREE_A;
  const lbl = text(425, 204, "Unknown", "sm hot b");
  const base = (panel: string[], r = TREE_A) =>
    draw(h, {
      show: TREE_A,
      cls: {
        ...ok(r.filter(i => i !== "a1")),
        ...(r.includes("a1") ? { a1: "off" as Cls } : {}),
      },
      panel,
    });
  const go = walk(
    order,
    5,
    (r, p) => base([], r) + circle(p[0], p[1], 6, "act")
  );
  const shown = ["t1", "c1", "t2", "b1"];
  const tap = moveAlong(
    [
      [585, 165],
      [490, 215],
      [425, 184],
    ],
    4,
    (x, y) => base(shown) + lbl + circle(x, y, 6, "bluebox")
  );
  const end = base(shown) + lbl + text(585, 222, "아무 일 없음", "b hot");
  return sc(
    "Action 에도 Unknown 을 두면 디코딩은 성공하고, 그 버튼을 눌러도 아무 일도 하지 않습니다.",
    [...go, base(shown) + lbl, ...tap, end]
  );
}

export const viz: NetViz = {
  title: "화면 트리에서 모르는 type 을 만나면",
  label:
    "화면 컴포넌트 트리에서 모르는 type 하나가 기본 다형성에서는 화면 전체 디코딩을 실패시키고 Unknown 으로 받으면 나머지가 그려지는 과정",
  W: 680,
  H: 266,
  scenes(): Scene[] {
    return [
      sceneBuild(),
      sceneDefault(),
      sceneContent(),
      sceneActionFail(),
      sceneActionFix(),
    ];
  },
};
