import {
  circle,
  rect,
  moveAlong,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export type Kind = "major" | "minor" | "patch";
export type Ver = [number, number, number];

/** 올린 자리 아래의 자리는 0 으로 되돌린다. */
export const bump = (v: Ver, k: Kind): Ver =>
  k === "major"
    ? [v[0] + 1, 0, 0]
    : k === "minor"
      ? [v[0], v[1] + 1, 0]
      : [v[0], v[1], v[2] + 1];

const EVENTS: { kind: Kind; label: string }[] = [
  { kind: "major", label: "호환 안 되는 변경" },
  { kind: "minor", label: "호환 유지 기능 추가" },
  { kind: "patch", label: "버그 수정" },
];
const KINDS: Kind[] = ["major", "minor", "patch"];
const NAMES = ["MAJOR", "MINOR", "PATCH"];
const EY = [75, 125, 175];
const CX = [300, 420, 540];

type Pt = [number, number];
const sc = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 150,
  caption,
});

function frame(v: Ver, hl: boolean[], ev: number, head: string): string {
  let g = text(440, 40, head, "h");
  EVENTS.forEach((e, i) => {
    g +=
      rect(16, EY[i], 210, 34, i === ev ? "cmp" : "box") +
      text(121, EY[i] + 22, e.label, "b");
  });
  v.forEach((n, i) => {
    g += rect(CX[i], 90, 100, 90, hl[i] ? "cmp" : "box", 8);
    g += `<text x="${CX[i] + 50}" y="148" text-anchor="middle" class="b" style="font-size:38px">${n}</text>`;
    g += text(CX[i] + 50, 203, NAMES[i], "mono sm b");
    if (i < 2) g += text(CX[i] + 110, 150, ".", "h");
  });
  return g;
}

const route = (e: number, c: number): Pt[] => [
  [226, EY[e] + 17],
  [262, 62],
  [CX[c] + 50, 62],
  [CX[c] + 50, 92],
];
const dot = (x: number, y: number) => circle(x, y, 8, "act");
const OFF = [false, false, false];

function intro(v: Ver): Scene {
  const f: string[] = [];
  EVENTS.forEach((_, i) => {
    f.push(
      ...moveAlong(
        route(i, i),
        4,
        (x, y) => frame(v, OFF, i, v.join(".")) + dot(x, y)
      )
    );
    f.push(
      frame(
        v,
        OFF.map((_, c) => c === i),
        i,
        v.join(".")
      )
    );
  });
  f.push(frame(v, OFF, -1, v.join(".")));
  return sc(f, "변경 종류마다 올리는 자리가 정해져 있습니다.");
}

function step(v: Ver, k: Kind, caption: string): { scene: Scene; next: Ver } {
  const e = KINDS.indexOf(k);
  const next = bump(v, k);
  const head = v.join(".") + " → " + next.join(".");
  const hot = KINDS.map((_, i) => i >= e);
  const f = [
    ...moveAlong(route(e, e), 6, (x, y) => frame(v, OFF, e, head) + dot(x, y)),
    frame(
      next,
      OFF.map((_, i) => i === e),
      e,
      head
    ),
    frame(next, hot, e, head),
  ];
  return { scene: sc(f, caption), next };
}

export const viz: NetViz = {
  title: "시맨틱 버저닝은 변경 종류에 따라 올리는 자리가 다르다",
  label:
    "버전 1.4.2 에서 기능 추가는 MINOR 를 올려 1.5.0, 버그 수정은 PATCH 를 올려 1.5.1, 호환 안 되는 변경은 MAJOR 를 올려 2.0.0 이 되는 애니메이션",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const v0: Ver = [1, 4, 2];
    const a = step(
      v0,
      "minor",
      "예시: 기능을 더하면 MINOR 가 오르고 PATCH 는 0 이 됩니다."
    );
    const b = step(a.next, "patch", "예시: 버그만 고치면 PATCH 만 오릅니다.");
    const c = step(
      b.next,
      "major",
      "예시: 호환이 깨지면 MAJOR 가 오르고 MINOR 와 PATCH 는 0 이 됩니다."
    );
    return [intro(v0), a.scene, b.scene, c.scene];
  },
};
