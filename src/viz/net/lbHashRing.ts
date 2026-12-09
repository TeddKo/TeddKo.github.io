import { circle, path, rect, text, type NetViz, type Scene } from "./svg.ts";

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

const colX = (i: number) => 92 + i * 47;

function table(n3: boolean, n4: boolean, moved: boolean): string {
  let g = text(16, 22, "서버 = 해시값 % N", "h", "start");
  g +=
    text(16, 61, "키", "sm mut", "start") +
    text(16, 97, "해시값", "sm mut", "start");
  HASHES.forEach((h, i) => {
    const x = colX(i);
    g += rect(x, 44, 40, 26, "box", 5) + text(x + 20, 61, "k" + (i + 1), "b");
    g += rect(x, 80, 40, 26, "panel", 5) + text(x + 20, 97, h, "mono sm");
    if (n3) {
      g +=
        rect(x, 120, 40, 28, "box", 5) +
        text(x + 20, 138, "S" + (modServer(h, 3) + 1), "b");
    }
    if (n4) {
      const mv = moved && modServer(h, 3) !== modServer(h, 4);
      g +=
        rect(x, 162, 40, 28, mv ? "cmp" : "box", 5) +
        text(x + 20, 180, "S" + (modServer(h, 4) + 1), mv ? "b hot" : "b");
    }
  });
  if (n3) g += text(16, 138, "N = 3", "b", "start");
  if (n4)
    g +=
      text(16, 180, "N = 4", "b", "start") +
      text(16, 194, "S4 추가", "sm mut", "start");
  if (moved)
    g += text(340, 236, "옮겨 간 키 " + movedByMod(3, 4) + "/" + K, "h hot");
  return g;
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
const DOT = ["act", "bluebox", "box", "off"];
const TXT = ["hot", "blue", "", "mut"];
const ARC = ["wire hot", "wire blue", "wire ink", "wire dash"];
const inv = (i: number) => (i < 2 ? " inv" : TXT[i] ? " " + TXT[i] : "");

/** nodes: 링 위 서버 위치, owners: 소속 계산에 쓰는 서버 위치(없으면 중립). */
function ring(nodes: number[], owners: number[] | null): string {
  let g = circle(CX, CY, R, "panel");
  if (owners) {
    const order = owners.map((_, i) => i).sort((a, b) => owners[a] - owners[b]);
    order.forEach((idx, k) => {
      g += arc(
        owners[order[(k + order.length - 1) % order.length]],
        owners[idx],
        ARC[idx]
      );
    });
  }
  g += text(CX, CY + 4, "시계 방향 →", "sm mut");
  HASHES.forEach((h, i) => {
    const o = owners ? ringOwner(h, owners) : -1;
    const [x, y] = pt(h);
    const [lx, ly] = pt(h, R + 16);
    g +=
      circle(x, y, 5, o < 0 ? "box" : DOT[o]) +
      text(lx, ly + 4, "k" + (i + 1), "sm " + (o < 0 ? "mut" : TXT[o]));
  });
  nodes.forEach((p, i) => {
    const [x, y] = pt(p);
    const [lx, ly] = pt(p, R - 24);
    g +=
      rect(x - 14, y - 9, 28, 18, DOT[i], 5) +
      text(x, y + 4, "S" + (i + 1), "b" + inv(i));
    g += text(lx, ly + 4, p, "sm mut");
  });
  return g;
}

function side(
  n: number,
  owners: number[] | null,
  counter: string,
  modLine: boolean
): string {
  let g = text(
    410,
    40,
    "키에서 시계 방향으로 처음 만나는 서버가 담당",
    "sm mut",
    "start"
  );
  const pos = n === 4 ? RING_AFTER : RING_BEFORE;
  for (let i = 0; i < n; i++) {
    const y = 80 + i * 30;
    const cnt = owners
      ? " · 키 " + HASHES.filter(h => ringOwner(h, owners) === i).length + "개"
      : "";
    g +=
      rect(410, y - 11, 30, 20, DOT[i], 5) +
      text(425, y + 4, "S" + (i + 1), "b" + inv(i));
    g += text(450, y + 4, "위치 " + pos[i] + cnt, "sm", "start");
  }
  if (modLine)
    g += text(
      410,
      212,
      "hash mod N: 옮겨 간 키 " + movedByMod(3, 4) + "/" + K,
      "h",
      "start"
    );
  if (counter) g += text(410, 236, counter, "h hot", "start");
  return g;
}

export const viz: NetViz = {
  title: "서버가 하나 늘면 키는 얼마나 옮겨 가나",
  label:
    "서버를 하나 늘렸을 때 hash mod N 과 해시 링에서 옮겨 가는 키의 개수 비교",
  W: 680,
  H: 310,
  scenes(): Scene[] {
    const ringMoved = "해시 링: 옮겨 간 키 " + movedByRing() + "/" + K;
    const r = (
      nodes: number[],
      owners: number[] | null,
      n: number,
      counter = "",
      modLine = false
    ) => ring(nodes, owners) + side(n, owners, counter, modLine);
    return [
      {
        svg: table(false, false, false),
        caption:
          "키 12개의 해시값입니다. hash mod N 으로 서버 번호를 정합니다.",
      },
      {
        svg: table(true, false, false),
        caption:
          "서버가 3대일 때는 해시값을 3 으로 나눈 나머지로 서버를 고릅니다.",
      },
      {
        svg: table(true, true, false),
        caption:
          "서버 S4 를 늘리면 N 이 4 가 되어 나머지를 모두 다시 계산합니다.",
      },
      {
        svg: table(true, true, true),
        caption:
          "12개 중 " +
          movedByMod(3, 4) +
          "개가 다른 서버로 옮겨 갑니다. 캐시라면 대부분 날아갑니다.",
      },
      {
        svg: r(RING_BEFORE, null, 3),
        caption: "이번에는 해시 링입니다. 서버와 키를 0~359 원 위에 올립니다.",
      },
      {
        svg: r(RING_BEFORE, RING_BEFORE, 3),
        caption:
          "키는 시계 방향으로 처음 만나는 서버가 담당합니다. 색이 같으면 같은 서버입니다.",
      },
      {
        svg: r(RING_AFTER, RING_BEFORE, 3),
        caption:
          "서버 S4 를 위치 " +
          NEW_POS +
          " 에 추가합니다. 나머지 서버는 그대로입니다.",
      },
      {
        svg: r(RING_AFTER, RING_AFTER, 4, ringMoved),
        caption:
          "S4(회색 점선) 바로 앞 구간(150~210)의 키 " +
          movedByRing() +
          "개만 S3 에서 S4 로 옮겨 갑니다. 나머지는 그대로입니다.",
      },
      {
        svg: r(RING_AFTER, RING_AFTER, 4, ringMoved, true),
        caption:
          "같은 서버 하나를 늘려도 hash mod N 은 " +
          movedByMod(3, 4) +
          "/12, 해시 링은 " +
          movedByRing() +
          "/12 만 옮겨 갑니다.",
      },
      {
        svg: r(RING_AFTER, RING_AFTER, 4, ringMoved, true),
        caption:
          "nginx 의 hash $key consistent; 가 이 방식입니다. 가상 노드로 서버마다 여러 위치를 주면 더 고르게 나뉩니다.",
      },
    ];
  },
};
