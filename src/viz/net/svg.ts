const esc = (s: string | number) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type Anchor = "start" | "middle" | "end";

export const text = (
  x: number,
  y: number,
  s: string | number,
  cls = "",
  anchor: Anchor = "middle"
) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;

export const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  cls = "box",
  rx = 6
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}" />`;

export const line = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cls = "wire"
) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" />`;

/** 화살표. cls 에 hot 이나 blue 가 있으면 같은 색 촉을 쓴다. */
export const arrow = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cls = "wire"
) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" marker-end="url(#net-ah${
    cls.includes("hot") ? "-hot" : cls.includes("blue") ? "-blue" : ""
  })" />`;

export const path = (d: string, cls = "wire") =>
  `<path d="${d}" class="${cls}" />`;

export const circle = (cx: number, cy: number, r: number, cls = "box") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}" />`;

const marker = (id: string, cls: string) =>
  `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path class="${cls}" d="M0 0L8 4L0 8z" /></marker>`;

export const DEFS = `<defs>${marker("net-ah", "ah")}${marker("net-ah-hot", "ah hot")}${marker("net-ah-blue", "ah blue")}</defs>`;

/** 한 장면: SVG 본문과 캡션. */
export type Scene = { svg: string; caption: string };

/** 시각화 하나의 정의. NetPlayer 가 scenes() 로 그리고, 레포 밖 GIF 렌더러도 같은 scenes() 를 쓴다. */
export type NetViz = {
  title: string;
  label: string;
  W: number;
  H: number;
  scenes: () => Scene[];
};
