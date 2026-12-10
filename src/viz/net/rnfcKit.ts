import {
  arrow,
  circle,
  line,
  lerp,
  rect,
  text,
  tween,
  type Scene,
} from "./svg.ts";

export type Node = { x: number; w: number; label: string };
export type Lane = {
  y: number;
  name: string;
  nodes: Node[];
  dot?: (p: number) => string;
};
/** 레인 진행도. 숫자 하나, 점 여러 개(배열), 점 없음(null). */
export type Prog = number | number[] | null;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** 꺾은선 points 위에서 시작점으로부터 거리 d 만큼 간 좌표. */
export function along(points: [number, number][], d: number): [number, number] {
  let rest = d;
  for (let k = 0; k < points.length - 1; k++) {
    const len = Math.hypot(
      points[k + 1][0] - points[k][0],
      points[k + 1][1] - points[k][1]
    );
    if (rest <= len || k === points.length - 2) {
      const u = len ? Math.min(1, rest / len) : 1;
      return [
        lerp(points[k][0], points[k + 1][0], u),
        lerp(points[k][1], points[k + 1][1], u),
      ];
    }
    rest -= len;
  }
  return points[0];
}

/** 선 → 상자 사각형 → 점 → 화살촉 → 상자 글자 → 이름표 순으로 그려, 점이 상자 위에 보이고 글자는 점 위에 남는다. */
export function lanesSvg(lanes: Lane[], ps: Prog[]): string {
  let wires = "";
  let dots = "";
  let boxes = "";
  let labels = "";
  let heads = "";
  let names = "";
  lanes.forEach((l, i) => {
    const first = l.nodes[0];
    const last = l.nodes[l.nodes.length - 1];
    const a = first.x + first.w / 2;
    const b = last.x + last.w / 2;
    const p = ps[i];
    const list = p === null ? [] : Array.isArray(p) ? p : [p];
    const lead = list.length ? Math.max(...list) : -1;
    names += text(14, l.y + 4, l.name, "b sm", "start");
    list.forEach(q => {
      if (q < 1)
        dots += circle(
          lerp(a, b, clamp01(q)),
          l.y,
          6,
          l.dot ? l.dot(q) : "act"
        );
    });
    l.nodes.forEach((n, k) => {
      const lit = lead >= 0 && lerp(a, b, clamp01(lead)) >= n.x + n.w / 2 - 0.5;
      boxes +=
        rect(n.x, l.y - 17, n.w, 34, "box") +
        (lit ? rect(n.x, l.y - 17, n.w, 34, "cmp") : "");
      labels += text(n.x + n.w / 2, l.y + 4, n.label, "b");
      const nx = l.nodes[k + 1];
      if (nx) {
        wires += line(n.x + n.w, l.y, nx.x - 8, l.y, "wire");
        heads += arrow(nx.x - 9, l.y, nx.x, l.y, "wire");
      }
    });
  });
  return wires + boxes + dots + heads + labels + names;
}

export const head = (s: string) => text(340, 16, s, "b");

/** 레인 위를 점이 지나가는 장면. at(t) 가 레인별 진행도를 돌려준다. */
export function laneScene(
  title: string,
  caption: string,
  lanes: Lane[],
  at: (t: number) => Prog[],
  n = 8,
  extra: string | ((t: number) => string) = "",
  stepMs = 140
): Scene {
  const steps = tween(
    n,
    t =>
      head(title) +
      lanesSvg(lanes, at(t)) +
      (typeof extra === "string" ? extra : extra(t))
  );
  return { svg: steps[n - 1], steps, caption, stepMs };
}

/** 꺾은선 points 전체 길이의 q(0~1) 지점. */
export function onPath(
  points: [number, number][],
  q: number
): [number, number] {
  const total = points
    .slice(1)
    .reduce(
      (a, p, i) => a + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]),
      0
    );
  return along(points, clamp01(q) * total);
}

/** 구간 [a, b] 에서 0 → 1 로 오르는 진행도. */
export const seg = (t: number, a: number, b: number) =>
  clamp01((t - a) / (b - a));

/** ink 색 사각형. 변수 색은 style 로 지정해 다크 모드에서도 따른다. */
export const inkRect = (x: number, y: number, w: number, h: number, rx = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" style="fill:var(--viz-ink)" />`;

/** 중심 y 에 놓는 이름표 상자. lit 이면 강조색을 덮는다. */
export const box = (
  x: number,
  y: number,
  w: number,
  label: string,
  lit = false
) =>
  rect(x, y - 17, w, 34, "box") +
  (lit ? rect(x, y - 17, w, 34, "cmp") : "") +
  text(x + w / 2, y + 4, label, "b");
