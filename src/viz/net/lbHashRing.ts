import {
  circle,
  lerp,
  moveAlong,
  path,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const HASHES = [8, 49, 80, 106, 132, 166, 178, 190, 243, 289, 316, 340];
export const RING_BEFORE = [30, 150, 270];
export const NEW_POS = 210;
export const RING_AFTER = [...RING_BEFORE, NEW_POS];
const K = HASHES.length;

export const modServer = (h: number, n: number) => h % n;
export const movedByMod = (n0: number, n1: number) =>
  HASHES.filter(h => modServer(h, n0) !== modServer(h, n1)).length;

/** 키에서 시계 방향으로 처음 만나는 서버. 끝까지 없으면 가장 앞(작은 위치) 서버로 감싼다. */
export function ringOwner(h: number, pos: number[]): number {
  let best = -1;
  for (let i = 0; i < pos.length; i++)
    if (pos[i] >= h && (best < 0 || pos[i] < pos[best])) best = i;
  return best >= 0 ? best : pos.indexOf(Math.min(...pos));
}
export const movedByRing = () =>
  HASHES.filter(h => ringOwner(h, RING_BEFORE) !== ringOwner(h, RING_AFTER))
    .length;

const DOT = ["act", "bluebox", "box", "cmp"];
const TXT = ["hot", "blue", "", "hot"];
const inv = (i: number) => (i < 2 ? " inv" : TXT[i] ? " " + TXT[i] : "");
const clamp = (v: number) => Math.min(1, Math.max(0, v));

const keyX = (i: number) => 62 + i * 50;
const KEY_Y = 46;
const bx = (j: number) => 25 + j * 160;
const BY = 110;
const slot = (i: number, j: number): [number, number] => [
  bx(j) + 25 + (i % 4) * 35,
  BY + 44 + Math.floor(i / 4) * 30,
];

type Fly = { i: number; x: number; y: number; j: number };

function table(
  s4: 0 | 1 | 2,
  label: string,
  chips: Fly[],
  count: number | null
): string {
  let g = "";
  HASHES.forEach((h, i) => {
    g +=
      rect(keyX(i) - 22, KEY_Y - 17, 44, 34, "panel", 5) +
      text(keyX(i), KEY_Y - 3, "k" + (i + 1), "b") +
      text(keyX(i), KEY_Y + 11, h, "mono sm mut");
  });
  for (let j = 0; j < 4; j++) {
    if (j === 3 && s4 === 0) continue;
    g += rect(bx(j), BY, 150, 124, j === 3 && s4 === 1 ? "soft" : "panel", 6);
    if (j < 3 || s4 === 2)
      g +=
        rect(bx(j) + 8, BY + 8, 28, 18, DOT[j], 5) +
        text(bx(j) + 22, BY + 21, "S" + (j + 1), "b" + inv(j));
  }
  g += text(25, 272, label, "h", "start");
  if (count !== null)
    g += text(655, 272, "옮겨 간 키 " + count + "/" + K, "h hot", "end");
  for (const c of chips)
    g +=
      rect(c.x - 17, c.y - 10, 34, 20, DOT[c.j], 4) +
      text(c.x, c.y + 4, "k" + (c.i + 1), "sm b" + inv(c.j));
  return g;
}

const lerp2 = (a: [number, number], b: [number, number], p: number) =>
  [lerp(a[0], b[0], p), lerp(a[1], b[1], p)] as [number, number];

/** 키 칩이 윗줄에서 mod 3 으로 정해진 버킷 칸으로 하나씩 내려온다. */
function fall(): string[] {
  return tween(13, t => {
    const f = t * 13;
    const chips: Fly[] = [];
    HASHES.forEach((h, i) => {
      const p = clamp((f - i * 0.5) / 6);
      if (p <= 0) return;
      const j = modServer(h, 3);
      const [x, y] = lerp2([keyX(i), KEY_Y], slot(i, j), p);
      chips.push({ i, x, y, j });
    });
    return table(0, "hash % 3", chips, null);
  });
}

/** S4 가 생기고 % 4 로 다시 계산한 키가 새 버킷으로 날아간다. */
function regroup(): string[] {
  const settled = (j: (h: number) => number): Fly[] =>
    HASHES.map((h, i) => {
      const [x, y] = slot(i, j(h));
      return { i, x, y, j: j(h) };
    });
  const before = settled(h => modServer(h, 3));
  const out = [
    table(1, "hash % 3", before, null),
    table(2, "hash % 3", before, null),
  ];
  const moved = HASHES.map(
    (h, i) => [i, modServer(h, 3) !== modServer(h, 4)] as const
  ).filter(x => x[1]);
  tween(10, t => {
    const f = t * 10;
    let done = 0;
    const chips: Fly[] = HASHES.map((h, i) => {
      const a = modServer(h, 3);
      const b = modServer(h, 4);
      const k = moved.findIndex(m => m[0] === i);
      const p = k < 0 ? 0 : clamp((f - k * 0.3) / 6);
      if (p >= 1) done++;
      const [x, y] = lerp2(slot(i, a), slot(i, b), p);
      return { i, x, y, j: p > 0 ? b : a };
    });
    out.push(table(2, "hash % 4", chips, done));
  });
  return out;
}

const CX = 200;
const CY = 160;
const R = 100;
const pt = (d: number, r = R): [number, number] => [
  +(CX + r * Math.sin((d * Math.PI) / 180)).toFixed(1),
  +(CY - r * Math.cos((d * Math.PI) / 180)).toFixed(1),
];
const arc = (a: number, b: number, cls: string) => {
  const [x1, y1] = pt(a);
  const [x2, y2] = pt(b);
  return path(
    "M" +
      x1 +
      " " +
      y1 +
      "A" +
      R +
      " " +
      R +
      " 0 " +
      ((b - a + 360) % 360 > 180 ? 1 : 0) +
      " 1 " +
      x2 +
      " " +
      y2,
    cls
  );
};
const ARC = ["wire hot", "wire blue", "wire ink", "wire dash"];

type RingState = {
  nodes: { i: number; x: number; y: number }[];
  owners: number[] | null;
  keyR: number;
  keyOwners: number[] | null;
  chips: { name: string; x: number; y: number }[];
  counts: number[];
  rows: number;
};

const place = (pos: number[]) =>
  pos.map((p, i) => ({ i, x: pt(p)[0], y: pt(p)[1] }));
const count = (pos: number[]) =>
  pos.map((_, i) => HASHES.filter(h => ringOwner(h, pos) === i).length);

function ring(o: RingState): string {
  let g = circle(CX, CY, R, "panel") + text(CX, 22, "해시 링 · 시계 방향", "h");
  if (o.owners) {
    const own = o.owners;
    const order = own.map((_, i) => i).sort((a, b) => own[a] - own[b]);
    order.forEach((idx, k) => {
      g += arc(
        own[order[(k + order.length - 1) % order.length]],
        own[idx],
        ARC[idx]
      );
    });
  }
  HASHES.forEach((h, i) => {
    const p = clamp(o.keyR - i * 0.1);
    if (p <= 0) return;
    const c = o.keyOwners ? ringOwner(h, o.keyOwners) : -1;
    const [x, y] = pt(h, R * p);
    g += circle(x, y, 5, c < 0 ? "box" : DOT[c]);
    if (p >= 1) {
      const [lx, ly] = pt(h, R + 16);
      g += text(lx, ly + 4, "k" + (i + 1), "sm " + (c < 0 ? "mut" : TXT[c]));
    }
  });
  o.nodes.forEach(n => {
    g +=
      rect(n.x - 14, n.y - 9, 28, 18, DOT[n.i], 5) +
      text(n.x, n.y + 4, "S" + (n.i + 1), "b" + inv(n.i));
  });
  o.chips.forEach(c => {
    g +=
      rect(c.x - 12, c.y - 8, 24, 16, "off", 4) +
      text(c.x, c.y + 4, c.name, "sm b mut");
  });
  const pos = RING_AFTER;
  for (let i = 0; i < o.rows; i++) {
    const y = 80 + i * 30;
    g +=
      rect(410, y - 11, 30, 20, DOT[i], 5) +
      text(425, y + 4, "S" + (i + 1), "b" + inv(i));
    g += text(450, y + 4, "위치 " + pos[i === 3 ? 3 : i], "sm mut", "start");
    g += rect(530, y - 7, 80, 14, "panel", 3);
    if (o.counts[i] > 0.05)
      g += rect(530, y - 7, Math.min(80, o.counts[i] * 20), 14, DOT[i], 3);
    g += text(622, y + 4, Math.round(o.counts[i]), "b", "start");
  }
  return g;
}

const base = (): RingState => ({
  nodes: place(RING_BEFORE),
  owners: null,
  keyR: 0,
  keyOwners: null,
  chips: [],
  counts: [0, 0, 0, 0],
  rows: 3,
});

/** 키 점이 중심에서 링 위 제 위치로 나가고, 시계 방향 첫 서버 색이 입혀진다. */
function spread(): string[] {
  const out = tween(10, t => ring({ ...base(), keyR: t * 2.1 }));
  const full = { ...base(), keyR: 3 };
  out.push(
    ...tween(3, t =>
      ring({
        ...full,
        owners: RING_BEFORE,
        keyOwners: RING_BEFORE,
        counts: count(RING_BEFORE).map(n => n * t),
      })
    )
  );
  return out;
}

/** S4 가 바깥에서 링으로 들어오고, 구간의 키 셋이 S3 에서 S4 로 안쪽 길을 따라 옮겨 간다. */
function join(): string[] {
  const full = {
    ...base(),
    keyR: 3,
    owners: RING_BEFORE,
    keyOwners: RING_BEFORE,
    counts: [...count(RING_BEFORE), 0],
  };
  const out: string[] = [];
  const slide = moveAlong([pt(NEW_POS, 150), pt(NEW_POS)], 6, (x, y) => ({
    i: 3,
    x,
    y,
  }));
  slide.forEach(n =>
    out.push(ring({ ...full, nodes: [...place(RING_BEFORE), n], rows: 4 }))
  );
  const moved = HASHES.map((h, i) => [h, i] as const).filter(
    ([h]) => ringOwner(h, RING_BEFORE) !== ringOwner(h, RING_AFTER)
  );
  const radii = [76, 56, 36];
  const track = (j: number) => {
    const pts: [number, number][] = [];
    for (let k = 0; k <= 6; k++)
      pts.push(
        pt(RING_BEFORE[2] - (RING_BEFORE[2] - NEW_POS) * (k / 6), radii[j])
      );
    return moveAlong(pts, 8, (x, y) => [x, y] as [number, number]);
  };
  const tracks = moved.map((_, j) => track(j));
  const nodes = place(RING_AFTER);
  const T = 8 + 2 * (moved.length - 1);
  for (let f = 1; f <= T; f++) {
    let left = 0;
    let arrived = 0;
    const chips = moved.map(([, i], j) => {
      const idx = Math.min(7, Math.max(-1, f - j * 2 - 1));
      if (idx >= 0) left++;
      if (idx === 7) arrived++;
      const [x, y] = idx < 0 ? pt(RING_BEFORE[2], radii[j]) : tracks[j][idx];
      return { name: "k" + (i + 1), x, y };
    });
    const c = count(RING_BEFORE);
    out.push(
      ring({
        ...full,
        nodes,
        chips,
        rows: 4,
        counts: [c[0], c[1], c[2] - left, arrived],
      })
    );
  }
  const fin = {
    ...full,
    nodes,
    rows: 4,
    owners: RING_AFTER,
    keyOwners: RING_AFTER,
    counts: count(RING_AFTER),
  };
  out.push(ring(fin), ring(fin));
  return out;
}

const CELL = 38;
function compare(nMod: number, nRing: number, show: boolean): string {
  const modKeys = HASHES.map((h, i) => [h, i] as const)
    .filter(([h]) => modServer(h, 3) !== modServer(h, 4))
    .map(x => x[1]);
  const ringKeys = HASHES.map((h, i) => [h, i] as const)
    .filter(([h]) => ringOwner(h, RING_BEFORE) !== ringOwner(h, RING_AFTER))
    .map(x => x[1]);
  let g = text(340, 40, "서버 3대 → 4대", "h");
  const row = (y: number, name: string, ks: number[], n: number) => {
    let r = text(16, y + 19, name, "b", "start");
    HASHES.forEach((_, i) => {
      const on = ks.slice(0, n).includes(i);
      r +=
        rect(150 + i * CELL, y, 32, 28, on ? "act" : "panel", 5) +
        text(
          166 + i * CELL,
          y + 18,
          "k" + (i + 1),
          "sm b" + (on ? " inv" : " mut")
        );
    });
    return (
      r +
      (show
        ? text(664, y + 19, Math.min(n, ks.length) + "/" + K, "h hot", "end")
        : "")
    );
  };
  g += row(90, "hash mod N", modKeys, nMod);
  g += row(170, "해시 링", ringKeys, nRing);
  return g;
}

function tally(): string[] {
  return Array.from({ length: 10 }, (_, s) =>
    compare(Math.min(s, 9), Math.min(s, 3), true)
  ).slice(1);
}

export const viz: NetViz = {
  title: "서버가 하나 늘면 키는 얼마나 옮겨 가나",
  label:
    "서버를 하나 늘렸을 때 hash mod N 과 해시 링에서 옮겨 가는 키의 개수 비교",
  W: 680,
  H: 310,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const add = (steps: string[], caption: string) =>
      scenes.push({
        svg: steps[steps.length - 1],
        steps,
        stepMs: 80,
        caption,
      });
    add(fall(), "키 12개를 해시값 % 3 으로 서버 셋에 나눕니다.");
    add(
      regroup(),
      "서버가 넷이 되면 % 4 로 다시 계산해 키 " +
        movedByMod(3, 4) +
        "개가 옮겨 갑니다."
    );
    add(spread(), "해시 링에서는 키가 시계 방향 첫 서버를 찾아 갑니다.");
    add(
      join(),
      "S4 를 위치 " +
        NEW_POS +
        " 에 두면 키 " +
        movedByRing() +
        "개만 S3 에서 옮겨 옵니다."
    );
    const t = tally();
    scenes.push({
      svg: t[t.length - 1],
      steps: t,
      stepMs: 80,
      caption:
        "옮겨 간 키는 hash mod N 이 " +
        movedByMod(3, 4) +
        "개, 해시 링이 " +
        movedByRing() +
        "개입니다.",
    });
    return scenes;
  },
};
