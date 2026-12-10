import {
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01 } from "./rvlcKit.ts";

type T = "A" | "B";
type Row = { x: number; y: number; w: number; tag: string; t: T; op: number };
type Rows = Record<string, Row>;

const slot = (i: number, tag: string, t: T, op = 1): Row => ({
  x: 34,
  y: 62 + i * 46,
  w: 222,
  tag,
  t,
  op,
});
const bin = (t: T, k: number, tag: string): Row => ({
  x: t === "A" ? 352 : 512,
  y: 98 + k * 40,
  w: 136,
  tag,
  t,
  op: 1,
});

function draw(
  title: string,
  lazy: boolean,
  rows: Rows,
  hot: string[] = [],
  probe: [number, number] | null = null
): string {
  const kind = lazy ? "contentType" : "viewType";
  let g =
    text(340, 18, title, "h") +
    rect(20, 36, 250, 212, "panel", 8) +
    text(145, 53, "화면", "b") +
    rect(330, 36, 330, 212, "panel", 8) +
    text(495, 53, lazy ? "재사용 대기" : "RecycledViewPool", "b");
  for (const [t, x] of [
    ["A", 345],
    ["B", 505],
  ] as const) {
    g +=
      rect(x, 70, 150, 160, "soft", 6) +
      text(x + 75, 87, kind + " " + t, "sm mut");
  }
  const rank = ([id, r]: [string, Row]) => (hot.includes(id) ? 1e4 : 0) + r.x;
  for (const [id, r] of Object.entries(rows).sort((p, q) => rank(p) - rank(q)))
    g += chip(
      r.x,
      r.y,
      r.w,
      34,
      r.tag,
      hot.includes(id) ? "act" : r.t === "A" ? "box" : "cmp",
      lazy ? 16 : 6,
      r.op
    );
  if (probe) g += circle(probe[0], probe[1], 8, "bluebox");
  return (
    g +
    rect(200, 282, 22, 14, "box", 3) +
    text(228, 293, kind + " A", "sm mut", "start") +
    rect(340, 282, 22, 14, "cmp", 3) +
    text(368, 293, kind + " B", "sm mut", "start") +
    rect(480, 282, 22, 14, "act", 3) +
    text(508, 293, lazy ? "데이터 교체" : "바인딩", "sm mut", "start")
  );
}

const ghost = (r: Row): Row => ({ ...r, op: 0 });

const along = (pts: [number, number][], t: number): [number, number] => {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const u = Math.min(1, d / len[k]);
  return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)];
};

function mix(a: Rows, b: Rows, f: number, bind: string[]): [Rows, string[]] {
  const out: Rows = {};
  const hot: string[] = [];
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const ra = a[id] ?? ghost(b[id]);
    const rb = b[id] ?? ghost(a[id]);
    out[id] = {
      x: lerp(ra.x, rb.x, f),
      y: lerp(ra.y, rb.y, f),
      w: lerp(ra.w, rb.w, f),
      tag: f < 0.5 ? ra.tag : rb.tag,
      t: rb.t,
      op: lerp(ra.op, rb.op, f),
    };
    if (bind.includes(id) && f > 0.3 && f < 0.95) hot.push(id);
  }
  return [out, hot];
}

const move = (
  title: string,
  lazy: boolean,
  a: Rows,
  b: Rows,
  n: number,
  bind: string[] = []
) =>
  tween(n, f => {
    const [r, hot] = mix(a, b, f, bind);
    return draw(title, lazy, r, hot);
  });

const R0: Rows = {
  h1: slot(0, "#1", "A"),
  h2: slot(1, "#2", "A"),
  h3: slot(2, "#3", "B"),
  h4: slot(3, "#4", "A"),
};
const R1: Rows = {
  h1: bin("A", 0, "#1"),
  h2: slot(0, "#2", "A"),
  h3: slot(1, "#3", "B"),
  h4: slot(2, "#4", "A"),
};
const R2: Rows = { ...R1, h1: slot(3, "#5", "A") };
const R3: Rows = {
  h2: bin("A", 0, "#2"),
  h3: slot(0, "#3", "B"),
  h4: slot(1, "#4", "A"),
  h1: slot(2, "#5", "A"),
  h5: slot(3, "#6", "B"),
};
const R2g: Rows = { ...R2, h5: slot(3, "#6", "B", 0) };

const RV = "RecyclerView";
const LC = "LazyColumn";

export const viz: NetViz = {
  title: "화면 밖으로 나간 항목은 어디로 가는가",
  label:
    "스크롤로 나간 ViewHolder 가 viewType 별 풀에 보관되어 다시 바인딩되는 과정과, LazyColumn 이 contentType 이 같은 composition 을 재사용하는 과정",
  W: 680,
  H: 304,
  scenes(): Scene[] {
    const first = tween(6, f => {
      const rows: Rows = {};
      Object.entries(R0).forEach(([id, r], k) => {
        rows[id] = { ...r, op: clamp01(f * 4 - k) };
      });
      return draw(RV, false, rows);
    });
    const s2 = move(RV, false, R0, R1, 6);
    const s3 = move(RV, false, R1, R2, 6, ["h1"]);
    const probePath: [number, number][] = [
      [262, 217],
      [346, 120],
      [300, 160],
      [300, 240],
      [580, 240],
      [580, 200],
    ];
    const s4 = tween(10, f => {
      const [rows] = mix(R2g, R3, clamp01(f / 0.4), []);
      const g = clamp01((f - 0.4) / 0.5);
      const settled = {
        ...rows,
        h5: { ...rows.h5, op: clamp01((f - 0.85) / 0.15) },
      };
      return draw(RV, false, settled, [], f < 0.4 ? null : along(probePath, g));
    });
    const l1 = move(LC, true, R0, R1, 4);
    const l2 = move(LC, true, R1, R2, 4, ["h1"]);
    const l3 = tween(5, f => {
      const [rows, hot] = mix(R2g, R3, f, ["h5"]);
      const h5 = { ...rows.h5, op: clamp01((f - 0.6) / 0.4) };
      return draw(LC, true, { ...rows, h5 }, hot);
    });
    const lz = [...l1, ...l2, ...l3];
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    return [
      sc(first, "화면에 보이는 항목만 ViewHolder 로 만듭니다."),
      sc(
        s2,
        "스크롤로 나간 ViewHolder 는 파괴되지 않고 viewType 별 풀로 들어갑니다."
      ),
      sc(
        s3,
        "새로 보일 항목에는 풀의 ViewHolder 를 꺼내 데이터만 다시 바인딩합니다."
      ),
      sc(
        s4,
        "viewType 이 다른 항목은 풀 A 의 ViewHolder 를 쓰지 못해 비어 있는 풀 B 를 거쳐 새로 만들어집니다."
      ),
      sc(
        lz,
        "LazyColumn 은 View 대신 composition 을, contentType 이 같은 항목끼리 재사용합니다."
      ),
    ];
  },
};
