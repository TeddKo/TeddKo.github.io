import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Node = {
  id: string;
  x: number;
  y: number;
  blob: boolean;
  parent?: string;
};
const NODES: Node[] = [
  { id: "root", x: 210, y: 76, blob: false },
  { id: "A", x: 110, y: 136, blob: false, parent: "root" },
  { id: "B", x: 210, y: 136, blob: false, parent: "root" },
  { id: "C", x: 310, y: 136, blob: false, parent: "root" },
  { id: "a1", x: 110, y: 196, blob: true, parent: "A" },
  { id: "b1", x: 180, y: 196, blob: true, parent: "B" },
  { id: "b2", x: 240, y: 196, blob: true, parent: "B" },
  { id: "c1", x: 290, y: 196, blob: true, parent: "C" },
  { id: "c2", x: 340, y: 196, blob: true, parent: "C" },
];
const at = (id: string) => NODES.find(n => n.id === id)!;

export const HAVE = ["A", "a1"];
export const WANT_BLOBS = ["b1", "c1"];

/** 이미 가진 것은 묻지 않고, 루트에서 시작해 없는 tree 를 재귀로, 그다음 원하는 blob 을 요청한다. */
export function plan(have = HAVE, wants = WANT_BLOBS) {
  const trees = ["root"];
  const kids = (p: string) => NODES.filter(n => n.parent === p && !n.blob);
  const walk = (p: string) =>
    kids(p).forEach(k => {
      if (!have.includes(k.id)) trees.push(k.id);
      walk(k.id);
    });
  walk("root");
  return { trees, blobs: wants.filter(b => !have.includes(b)) };
}

type St = Record<string, 0 | 1 | 2>;
const cls = ["off", "box", "act"];

const START: St = {
  root: 0,
  A: 1,
  B: 0,
  C: 0,
  a1: 1,
  b1: 0,
  b2: 0,
  c1: 0,
  c2: 0,
};
const upd = (s: St, ids: string[], v: 0 | 1 | 2): St => {
  const o = { ...s };
  for (const k in o) if (o[k] === 2) o[k] = 1;
  for (const i of ids) o[i] = v;
  return o;
};

const CHIPS = (c: [number, number, string][]) =>
  c
    .map(([x, y, k]) =>
      circle(x, y, k === "q" ? 5 : 6, k === "q" ? "bluebox" : "act")
    )
    .join("");

function draw(
  head: string,
  st: St,
  chips: [number, number, string][] = [],
  right = "",
  note = ""
): string {
  let g = text(340, 20, head, "h");
  g +=
    rect(20, 34, 380, 200, "panel", 8) +
    text(32, 52, "scn 클라이언트", "sm mut", "start");
  for (const n of NODES)
    if (n.parent)
      g += line(at(n.parent).x, at(n.parent).y, n.x, n.y, "wire faint");
  for (const n of NODES) {
    g += rect(n.x - 23, n.y - 13, 46, 26, cls[st[n.id]], n.blob ? 13 : 5);
    g += text(n.x, n.y + 4, n.id, st[n.id] === 2 ? "b inv" : "b");
  }
  if (note) g += text(240, 228, note, "sm mut");
  g += right;
  g += CHIPS(chips);
  g +=
    rect(20, 244, 22, 12, "box", 3) +
    text(48, 254, "받음", "sm mut", "start") +
    rect(100, 244, 22, 12, "off", 3) +
    text(128, 254, "없음", "sm mut", "start") +
    rect(180, 244, 22, 12, "act", 3) +
    text(208, 254, "방금 받음", "sm mut", "start") +
    rect(300, 244, 22, 12, "box", 2) +
    text(328, 254, "tree", "sm mut", "start") +
    rect(370, 244, 22, 12, "box", 6) +
    text(398, 254, "blob", "sm mut", "start");
  return g;
}

const SRV =
  rect(520, 100, 120, 70, "cmp", 8) +
  text(580, 140, "서버", "b") +
  line(400, 135, 520, 135, "wire faint");
const srv = (hot = false) =>
  line(400, 135, 520, 135, "wire faint") +
  rect(520, 100, 120, 70, hot ? "cmp" : "box", 8) +
  text(580, 140, "서버", "b");

/** 요청 칩이 나가고(q), 응답 칩이 서버에서 노드로 들어온다. */
function exchange(
  head: string,
  st: St,
  ids: string[],
  mid = 4,
  back = 6
): string[] {
  const ys = ids.length > 1 ? [127, 143] : [135];
  const out: string[] = [];
  moveAlong(
    [
      [402, 135],
      [518, 135],
    ],
    mid,
    (x, y) => [x, y] as [number, number]
  ).forEach(p =>
    out.push(
      draw(
        head,
        st,
        ids.map((_, i) => [p[0], ys[i], "q"] as [number, number, string]),
        srv()
      )
    )
  );
  const paths = ids.map((id, i) =>
    moveAlong(
      [
        [518, ys[i]],
        [402, ys[i]],
        [at(id).x + 22, at(id).y],
      ],
      back,
      (x, y) => [x, y] as [number, number]
    )
  );
  for (let k = 0; k < back; k++)
    out.push(
      draw(
        head,
        st,
        ids.map(
          (_, i) =>
            [paths[i][k][0], paths[i][k][1], "r"] as [number, number, string]
        ),
        srv(true)
      )
    );
  return out;
}

export const viz: NetViz = {
  title: "scn 은 원하는 tree 와 blob 만 요청합니다",
  label:
    "scn 클라이언트가 루트 tree 부터 없는 tree 를 재귀로, 이어서 원하는 blob 을 요청하고, 어느 캐시든 같은 객체로 답하는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const mk = (caption: string, steps: string[]): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    const s1 = upd(START, ["root"], 2);
    const s2 = upd(s1, ["B", "C"], 2);
    const s3 = upd(s2, ["b1", "c1"], 2);
    const f1 = [
      ...exchange("루트 tree 요청", START, ["root"]),
      draw("루트 tree 요청", s1, [], srv()),
    ];
    const f2 = [
      ...exchange("없는 tree 만 재귀 요청", upd(s1, [], 1), ["B", "C"]),
      draw("없는 tree 만 재귀 요청", s2, [], srv()),
    ];
    const f3 = [
      ...exchange("그다음 원하는 blob", upd(s2, [], 1), ["b1", "c1"]),
      draw("그다음 원하는 blob", s3, [], srv(), "b2, c2 는 요청 안 함"),
    ];
    const s3b = upd(s3, [], 1);
    const badge = (x: number, y: number, k: string) =>
      rect(x, y, 30, 20, "box", 10) + text(x + 15, y + 14, k, "sm b");
    const caches = (hit: number) =>
      [0, 1, 2]
        .map(i => {
          const y = 44 + i * 68;
          return (
            line(400, 135, 520, y + 22, "wire faint") +
            rect(520, y, 130, 44, i === hit ? "cmp" : "box", 8) +
            text(540, y + 27, "캐시", "b") +
            badge(574, y + 12, "c2") +
            badge(610, y + 12, "b2")
          );
        })
        .join("");
    const ask = (id: string, ci: number, st: St): string[] => {
      const head = id + " 가 필요해지면";
      const y = 44 + ci * 68 + 22;
      const pt = (x: number, yy: number) => [x, yy] as [number, number];
      return [
        ...moveAlong(
          [
            [402, 135],
            [518, y],
          ],
          4,
          pt
        ).map(p => draw(head, st, [[p[0], p[1], "q"]], caches(-1))),
        ...moveAlong(
          [
            [518, y],
            [402, 135],
            [at(id).x + 22, at(id).y],
          ],
          6,
          pt
        ).map(p => draw(head, st, [[p[0], p[1], "r"]], caches(ci))),
      ];
    };
    const s4a = upd(s3b, ["c2"], 2);
    const f4 = [
      ...ask("c2", 2, s3b),
      draw("c2 가 필요해지면", s4a, [], caches(2)),
      ...ask("b2", 0, upd(s4a, [], 1)),
      draw("b2 가 필요해지면", upd(s4a, ["b2"], 2), [], caches(0)),
    ];
    return [
      mk("scn 은 루트 tree 를 먼저 요청해 받습니다.", f1),
      mk(
        "루트에서 없는 tree 만 재귀로 요청하고, 이미 가진 A 는 요청하지 않습니다.",
        f2
      ),
      mk(
        "그다음 원하는 blob 에 대해서만 요청하고, 나머지는 받지 않습니다.",
        f3
      ),
      mk(
        "c2 요청은 한 캐시가, 이어진 b2 요청은 다른 캐시가 같은 불변 객체로 답합니다.",
        f4
      ),
    ];
  },
};
