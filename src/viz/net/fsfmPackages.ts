import {
  circle,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { at, edge, node, scene, type Pt } from "./fsfmKit.ts";

type Box = [number, number, number, number];

export const BOX: Record<string, Box> = {
  app: [290, 8, 100, 28],
  router: [290, 54, 100, 28],
  feature_search: [60, 100, 130, 36],
  feature_favorites: [275, 100, 130, 36],
  feature_root: [490, 100, 130, 36],
  shared_ui: [40, 170, 100, 28],
  core_domain: [290, 170, 100, 28],
  core_data: [520, 170, 100, 28],
  core_designsystem: [25, 228, 140, 28],
  core_network: [400, 228, 110, 28],
  core_database: [540, 228, 110, 28],
  shared_common: [275, 280, 130, 28],
  shared_util: [500, 280, 100, 28],
};

/** 의존 방향(from, to)과 그리는 선. 같은 group 은 한 장면에서 함께 그려진다. */
export const EDGES: { group: number; from: string; to: string; p: Pt[] }[] = [
  {
    group: 0,
    from: "app",
    to: "router",
    p: [
      [340, 36],
      [340, 54],
    ],
  },
  {
    group: 0,
    from: "app",
    to: "core_designsystem",
    p: [
      [290, 16],
      [8, 16],
      [8, 242],
      [25, 242],
    ],
  },
  {
    group: 0,
    from: "app",
    to: "shared_common",
    p: [
      [290, 28],
      [18, 28],
      [18, 294],
      [275, 294],
    ],
  },
  {
    group: 0,
    from: "app",
    to: "core_data",
    p: [
      [390, 22],
      [672, 22],
      [672, 184],
      [620, 184],
    ],
  },
  {
    group: 1,
    from: "router",
    to: "feature_favorites",
    p: [
      [340, 82],
      [340, 100],
    ],
  },
  {
    group: 1,
    from: "router",
    to: "feature_search",
    p: [
      [340, 82],
      [340, 91],
      [125, 91],
      [125, 100],
    ],
  },
  {
    group: 1,
    from: "router",
    to: "feature_root",
    p: [
      [340, 82],
      [340, 91],
      [555, 91],
      [555, 100],
    ],
  },
  ...[
    ["feature_search", 125],
    ["feature_favorites", 340],
  ].flatMap(([from, sx]) =>
    [
      ["shared_ui", 90],
      ["core_domain", 340],
      ["core_data", 570],
    ].map(([to, tx]) => ({
      group: 1,
      from: from as string,
      to: to as string,
      p: [
        [sx as number, 136],
        [sx as number, 152],
        [tx as number, 152],
        [tx as number, 170],
      ] as Pt[],
    }))
  ),
  ...[
    ["shared_ui", 90],
    ["core_domain", 340],
  ].map(([to, tx]) => ({
    group: 1,
    from: "feature_root",
    to: to as string,
    p: [
      [555, 136],
      [555, 160],
      [tx as number, 160],
      [tx as number, 170],
    ] as Pt[],
  })),
  {
    group: 2,
    from: "core_data",
    to: "core_domain",
    p: [
      [520, 184],
      [390, 184],
    ],
  },
  {
    group: 2,
    from: "core_data",
    to: "core_network",
    p: [
      [550, 198],
      [550, 213],
      [455, 213],
      [455, 228],
    ],
  },
  {
    group: 2,
    from: "core_data",
    to: "core_database",
    p: [
      [595, 198],
      [595, 228],
    ],
  },
  {
    group: 2,
    from: "shared_ui",
    to: "core_designsystem",
    p: [
      [90, 198],
      [90, 228],
    ],
  },
  {
    group: 3,
    from: "core_domain",
    to: "shared_common",
    p: [
      [340, 198],
      [340, 280],
    ],
  },
  {
    group: 3,
    from: "core_network",
    to: "shared_util",
    p: [
      [455, 256],
      [455, 268],
      [530, 268],
      [530, 280],
    ],
  },
  {
    group: 3,
    from: "core_database",
    to: "shared_util",
    p: [
      [595, 256],
      [595, 268],
      [570, 268],
      [570, 280],
    ],
  },
];

/** from 이 직접 의존하는 패키지 목록. */
export const depsOf = (from: string) =>
  EDGES.filter(e => e.from === from).map(e => e.to);

/** to 로 들어오는 의존선 수. */
export const inDegree = (to: string) => EDGES.filter(e => e.to === to).length;

function draw(
  prog: number[],
  hl: string[] = [],
  ex = "",
  impact = false
): string {
  let g = "";
  for (const [name, [x, y, w, h]] of Object.entries(BOX)) {
    const cls = hl.includes(name) ? "cmp" : "box";
    if (name === "feature_root")
      g +=
        rect(x, y, w, h, cls, 6) +
        text(x + w / 2, y + 15, name, "b sm") +
        text(x + w / 2, y + 29, "core_data 미사용", "sm mut");
    else g += node(x, y, w, h, name, cls);
  }
  for (const e of EDGES) g += edge(e.p, prog[e.group] ?? 0, "wire");
  if (hl.includes("core_network"))
    g += text(394, 246, "교체", "sm hot b", "end");
  g +=
    text(146, 188, "RepositoryCard", "sm mut", "start") +
    text(172, 246, "colors · theme · typography", "sm mut", "start") +
    text(20, 326, "A → B : A 가 B 에 의존", "sm mut", "start");
  if (impact)
    g +=
      circle(238, 322, 3, "wire hot") +
      circle(238, 322, 7, "wire hot") +
      text(252, 326, "변경 영향", "sm hot b", "start");
  return g + ex;
}

const done = [1, 1, 1, 1];

export const viz: NetViz = {
  title: "search_favorites 패키지의 의존 방향",
  label:
    "app 에서 feature, core, shared 패키지로 의존선이 이어지고 core_domain 으로 들어오는 선이 가장 많으며 데이터 소스 교체가 core_data 에서 멈추는 과정",
  W: 680,
  H: 336,
  scenes(): Scene[] {
    const grow = (group: number) =>
      tween(7, t =>
        draw(done.map((_, i) => (i < group ? 1 : i === group ? t : 0)))
      );
    const captions = [
      "app 에서 의존선 네 개가 나갑니다.",
      "router 는 feature 셋으로, feature 는 shared_ui·core 로 이어집니다.",
      "core_data 는 core 셋을, shared_ui 는 core_designsystem 을 가리킵니다.",
      "core_domain 은 shared_common 하나만 가리킵니다.",
    ];
    const out: Scene[] = captions.map((c, g) => scene(c, grow(g)));
    const rev: Pt[] = [
      [455, 222],
      [455, 213],
      [550, 213],
      [550, 206],
    ];
    const wave = (x: number, y: number) =>
      circle(x, y, 4, "wire hot") + circle(x, y, 8, "wire hot");
    const inbound = EDGES.filter(e => e.to === "core_domain").map(e => e.p);
    out.push(
      scene("core_domain 으로 들어오는 선이 가장 많습니다.", [
        ...tween(6, t =>
          draw(
            done,
            ["core_domain"],
            inbound.map(p => circle(...at(p, t * 0.85), 5, "act")).join("")
          )
        ),
        draw(
          done,
          ["core_domain"],
          text(350, 216, inDegree("core_domain") + " in", "sm hot b", "start")
        ),
      ])
    );
    out.push(
      scene("core_network 를 교체해도 변경은 core_data 에서 멈춥니다.", [
        ...moveAlong(rev, 7, (x, y) =>
          draw(done, ["core_network"], wave(x, y), true)
        ),
        draw(done, ["core_network", "core_data"], "", true),
      ])
    );
    return out;
  },
};
