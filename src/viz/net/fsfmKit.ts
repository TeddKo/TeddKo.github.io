import { circle, rect, text, type Scene } from "./svg.ts";

export type Pt = [number, number];

const lens = (p: Pt[]) =>
  p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));

/** 꺾은선 p 를 비율 t 까지 따라간 점들. 마지막 점이 현재 위치다. */
export function upTo(p: Pt[], t: number): Pt[] {
  const l = lens(p);
  let d = t * l.reduce((a, b) => a + b, 0);
  const out: Pt[] = [p[0]];
  for (let k = 0; k < l.length; k++) {
    if (d >= l[k]) {
      out.push(p[k + 1]);
      d -= l[k];
      continue;
    }
    const u = l[k] ? d / l[k] : 1;
    out.push([
      p[k][0] + (p[k + 1][0] - p[k][0]) * u,
      p[k][1] + (p[k + 1][1] - p[k][1]) * u,
    ]);
    break;
  }
  return out;
}

export const at = (p: Pt[], t: number): Pt => upTo(p, t).at(-1)!;

const d = (p: Pt[]) =>
  "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L");

export const wire = (p: Pt[], cls = "wire") =>
  `<path d="${d(p)}" class="${cls}" />`;

export const wireArrow = (p: Pt[], cls = "wire") =>
  `<path d="${d(p)}" class="${cls}" marker-end="url(#net-ah${
    cls.includes("hot") ? "-hot" : cls.includes("blue") ? "-blue" : ""
  })" />`;

/** 선이 t 만큼 자라며 끝에 점이 달려가고, 도착하면 점 대신 화살촉이 붙는다. */
export function edge(p: Pt[], t: number, cls = "wire"): string {
  if (t >= 1) return wireArrow(p, cls);
  if (t <= 0) return "";
  const q = upTo(p, t);
  const e = q[q.length - 1];
  return wire(q, cls) + circle(e[0], e[1], 4, "act");
}

export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, "b sm");

export const scene = (
  caption: string,
  steps: string[],
  stepMs = 120
): Scene => ({ svg: steps[steps.length - 1], steps, stepMs, caption });
