import { circle, line, rect, text, tween, lerp, type Scene } from "./svg.ts";

export const W = 680;
export const H = 286;
export const PY = 28;
export const PH = 222;
export const PW = 210;
export const PX = [10, 235, 460];
export const NW = 58;
export const NH = 24;

export type Lay = 3 | 5;
export type NS = "idle" | "run" | "hit" | "skip";
export type DS = "idle" | "hit" | "done";
export type Pt = [number, number];

/** 5: App, Sidebar, Counter, Label, Icon. 3: Counter, Icon, Label. */
const LAYOUT = {
  5: {
    names: ["App", "Sidebar", "Counter", "Label", "Icon"],
    pos: [
      [105, 58],
      [48, 115],
      [152, 115],
      [92, 172],
      [168, 172],
    ] as Pt[],
    edges: [
      [0, 1],
      [0, 2],
      [2, 3],
      [2, 4],
    ],
  },
  3: {
    names: ["Counter", "Icon", "Label"],
    pos: [
      [105, 80],
      [50, 150],
      [160, 150],
    ] as Pt[],
    edges: [
      [0, 1],
      [0, 2],
    ],
  },
};

export const at = (p: number, i: number, lay: Lay): Pt => [
  PX[p] + LAYOUT[lay].pos[i][0],
  PY + LAYOUT[lay].pos[i][1],
];
export const rightOf = (p: number, i: number, lay: Lay): Pt => {
  const [x, y] = at(p, i, lay);
  return [x + NW / 2, y];
};

const CLS = { idle: "box", run: "act", hit: "cmp", skip: "off" };

export const head = (t: string) => text(340, 16, t, "b");

export const frameBox = (p: number, title: string, dashed = false) =>
  rect(PX[p], PY, PW, PH, dashed ? "soft" : "panel", 8) +
  text(PX[p] + PW / 2, PY + 20, title, "h");

export function compPanel(
  p: number,
  lay: Lay,
  st: NS[],
  title: string,
  o: { dashed?: boolean; badges?: string[] } = {}
): string {
  const L = LAYOUT[lay];
  let g = frameBox(p, title, o.dashed);
  for (const [a, b] of L.edges) {
    const [x1, y1] = at(p, a, lay);
    const [x2, y2] = at(p, b, lay);
    g += line(x1, y1 + NH / 2, x2, y2 - NH / 2, "wire faint");
  }
  L.names.forEach((_, i) => {
    const [x, y] = at(p, i, lay);
    g += rect(x - NW / 2, y - NH / 2, NW, NH, CLS[st[i]], 6);
  });
  L.names.forEach((n, i) => {
    const [x, y] = at(p, i, lay);
    g += text(
      x,
      y + 4,
      n,
      st[i] === "run" ? "b inv" : st[i] === "skip" ? "sm mut" : "b"
    );
    if (o.badges?.[i]) g += text(x, y + NH / 2 + 13, o.badges[i], "sm mut");
  });
  return g;
}

export function domPanel(
  p: number,
  lay: Lay,
  st: DS[],
  num: number,
  title = "실제 DOM"
): string {
  const L = LAYOUT[lay];
  const li = lay === 5 ? 3 : 2;
  const changed = st.filter(s => s === "done").length;
  let g = frameBox(p, title);
  for (const [a, b] of L.edges) {
    const [x1, y1] = at(p, a, lay);
    const [x2, y2] = at(p, b, lay);
    g += line(x1, y1 + 10, x2, y2 - 10, "wire faint");
  }
  L.names.forEach((_, i) => {
    const [x, y] = at(p, i, lay);
    g += rect(
      x - 18,
      y - 10,
      36,
      20,
      st[i] === "done" ? "bluebox" : st[i] === "hit" ? "cmp" : "box",
      5
    );
  });
  const [lx, ly] = at(p, li, lay);
  g += text(lx, ly + 4, num, st[li] === "done" ? "b inv" : "b");
  g += text(
    PX[p] + PW / 2,
    PY + PH - 12,
    "고친 노드 " + changed,
    changed ? "sm b blue" : "sm mut"
  );
  return g;
}

const LEG = {
  run: ["실행·신호"],
  hit: ["변경 지점"],
  dom: ["고쳐진 DOM"],
  skip: ["건너뜀"],
  old: ["옛 값"],
};
export function legend(...keys: (keyof typeof LEG)[]): string {
  const y = PY + PH + 22;
  let x = 340 - (keys.length * 118) / 2 + 10;
  let g = "";
  for (const k of keys) {
    g +=
      k === "run"
        ? circle(x + 7, y - 4, 6, "act")
        : rect(
            x,
            y - 10,
            16,
            12,
            k === "hit" ? "cmp" : k === "dom" ? "bluebox" : "off",
            3
          );
    g += text(x + 22, y + 1, LEG[k][0], "sm mut", "start");
    x += 118;
  }
  return g;
}

export const dots = (l: Pt[]) =>
  l.map(([x, y]) => circle(x, y, 6, "act")).join("");

export const ring = (x: number, y: number, r: number) =>
  circle(x, y, r, "wire hot");

export const mix = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

export { tween };

export const scene = (
  frames: string[],
  caption: string,
  stepMs = 80
): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs,
  caption,
});

export const speed = (ss: Scene[], ms: number): Scene[] =>
  ss.map(s => ({ ...s, stepMs: ms }));
