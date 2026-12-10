import {
  arrow,
  circle,
  lerp,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const N = 3;
/** 숫자 키는 나머지, 문자열 키는 글자 코드 합의 나머지로 파티션을 정한다. */
export const partition = (key: string | number, n = N): number =>
  typeof key === "number"
    ? key % n
    : [...key].reduce((s, c) => s + c.charCodeAt(0), 0) % n;
/** 요청 키 목록이 파티션마다 몇 건씩 가는지. */
export const load = (keys: (string | number)[], n = N): number[] => {
  const c = Array<number>(n).fill(0);
  keys.forEach(k => c[partition(k, n)]++);
  return c;
};
export const REQ_CUSTOMER = Array.from({ length: 12 }, (_, i) => i + 1);
export const REQ_DATE = Array<string>(12).fill("11-09");
/** 이 그림의 예시: 파티션 키로 묻는 질의는 파티션 1개, 그 밖의 속성 질의는 전부 본다. */
export const touched = (byKey: boolean, n = N) => (byKey ? 1 : n);

type Pt = [number, number];
const pt = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const dot = (p: Pt, cls = "act", label?: string) =>
  circle(p[0], p[1], label ? 10 : 6, cls) +
  (label ? text(p[0], p[1] + 4, label, "sm b inv") : "");
const bar = (x: number, y: number, w: number, f: number, cls: string) =>
  rect(x, y, w, 12, "panel", 3) +
  (f > 0.02 ? rect(x, y, w * Math.min(1, f), 12, cls, 3) : "");
const mk = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 70,
  caption,
});
const CLIENT = (label: string, y = 100) =>
  rect(12, y, 80, 36, "box", 6) + text(52, y + 23, label, "b");

/** 요청 j 는 2 걸음 간격으로 출발해 4 걸음 동안 난다. */
const prog = (f: number, j: number) => clamp((f - 2 * j) / 4);

function single(f: number): string {
  const n = 5;
  const arrived = Array.from({ length: n }, (_, j) => prog(f, j)).filter(
    p => p >= 1
  ).length;
  const grow = clamp((f - 12) / 4);
  const x = lerp(300, 270, grow);
  const w = lerp(140, 200, grow);
  const y = lerp(70, 40, grow);
  const h = lerp(100, 170, grow);
  const load = (arrived / n) * lerp(1, 0.45, grow);
  let g =
    text(16, 24, "관계형 서버 한 대 · 수치는 예시", "h", "start") +
    CLIENT("요청") +
    rect(x, y, w, h, grow >= 1 ? "cmp" : "box", 8) +
    text(x + w / 2, y + 24, "DB 서버", "b" + (grow >= 1 ? " hot" : "")) +
    bar(x + 14, y + h - 26, w - 28, load, load >= 1 ? "act" : "bluebox") +
    text(
      x + w / 2,
      y + h - 36,
      Math.round(load * 100) + "%",
      "sm b" + (load >= 1 ? " hot" : "")
    );
  for (let j = 0; j < n; j++) {
    const p = prog(f, j);
    if (p > 0 && p < 1) g += dot(pt([92, 118], [x - 2, y + 40], p));
  }
  if (grow > 0) g += text(560, 118, "사양 증설", "b hot", "start");
  return g;
}

const RP: Pt[] = [
  [468, 65],
  [468, 135],
];
const PRI: Pt = [335, 198];
function replicas(f: number): string {
  const ev: { w: boolean; r: number }[] = [
    { w: false, r: 0 },
    { w: true, r: 0 },
    { w: false, r: 1 },
    { w: true, r: 0 },
  ];
  const reads = [0, 0];
  let writes = 0;
  let dots = "";
  ev.forEach((e, j) => {
    const p = prog(f, j);
    const to: Pt = e.w ? [PRI[0] - 78, PRI[1]] : [RP[e.r][0] - 2, RP[e.r][1]];
    if (p >= 1) e.w ? writes++ : reads[e.r]++;
    if (p > 0 && p < 1)
      dots += dot(pt([92, 118], to, p), e.w ? "act" : "bluebox");
    if (e.w && p >= 1) {
      const q = clamp((f - 2 * j - 4) / 3);
      if (q > 0 && q < 1)
        RP.forEach(
          r =>
            (dots += dot(
              pt([PRI[0] + 70, PRI[1]], [r[0] + 40, r[1] + 22], q),
              "off"
            ))
        );
    }
  });
  const node = (p: Pt, name: string, fl: number, cls: string) =>
    rect(p[0], p[1] - 24, 172, 50, "box", 6) +
    text(p[0] + 86, p[1] - 6, name, "b") +
    bar(p[0] + 16, p[1] + 6, 140, fl, cls);
  return (
    text(16, 24, "읽기 복제본", "h", "start") +
    CLIENT("요청") +
    node(RP[0], "읽기 복제본 1", reads[0] / 2, "bluebox") +
    node(RP[1], "읽기 복제본 2", reads[1] / 2, "bluebox") +
    rect(PRI[0] - 78, PRI[1] - 24, 172 - 20, 50, "box", 6) +
    text(PRI[0] + 8, PRI[1] - 6, "기본 서버", "b") +
    bar(
      PRI[0] - 62,
      PRI[1] + 6,
      124,
      writes / 2,
      writes >= 2 ? "act" : "bluebox"
    ) +
    (writes >= 2
      ? text(PRI[0] + 8, PRI[1] + 40, "쓰기는 여기뿐", "sm b hot")
      : "") +
    dots
  );
}

const SH: Pt[] = [
  [400, 55],
  [400, 133],
  [400, 211],
];
function shards(f: number): string {
  const keys = [1, 2, 3];
  const cnt = [0, 0, 0];
  let dots = "";
  keys.forEach((k, j) => {
    const s = partition(k);
    const p = prog(f, j);
    if (p >= 1) cnt[s]++;
    if (p > 0 && p < 1)
      dots += dot(pt([92, 118], [SH[s][0] - 2, SH[s][1]], p), "act", String(k));
  });
  const tx = clamp((f - 8) / 5);
  const ends = [0, 2];
  if (tx > 0 && tx < 1)
    ends.forEach(
      s =>
        (dots += dot(
          pt([92, 118], [SH[s][0] - 2, SH[s][1]], tx),
          "bluebox",
          "TX"
        ))
    );
  let g =
    text(16, 24, "샤딩: 키 % " + N + " (예시)", "h", "start") + CLIENT("쓰기");
  SH.forEach((p, i) => {
    const hot = tx >= 1 && ends.includes(i);
    g +=
      rect(p[0], p[1] - 26, 200, 52, hot ? "cmp" : "box", 8) +
      text(p[0] + 46, p[1] + 5, "샤드 " + i, "b" + (hot ? " hot" : "")) +
      bar(p[0] + 92, p[1] - 6, 96, cnt[i] / 3, "bluebox");
  });
  if (tx >= 1) g += text(260, 262, "샤드 0·2 를 가로지르는 트랜잭션", "b hot");
  return g + dots;
}

const BX = [70, 170, 270];
const BASE = 226;
const UNIT = 12;
function keys(f: number): string {
  const round = Math.min(3, Math.floor(f / 3));
  const t = ((f % 3) + 1) / 3;
  const done = f >= 12 ? 4 : round + (t === 1 ? 1 : 0);
  let g = "";
  const panel = (ox: number, title: string, reqs: (string | number)[]) => {
    const c = load(reqs.slice(0, done * 3));
    const hi = Math.max(...c);
    g +=
      rect(4 + ox, 4, 332, 262, "panel", 8) +
      text(16 + ox, 26, title, "h", "start");
    BX.forEach((x, i) => {
      const h = c[i] * UNIT;
      const hot = hi > N + 1 && c[i] === hi;
      g +=
        (h
          ? rect(ox + x - 25, BASE - h, 50, h, hot ? "act" : "bluebox", 3)
          : "") +
        text(ox + x, BASE - h - 8, c[i], "b" + (hot ? " hot" : "")) +
        text(ox + x, 244, "파티션 " + (i + 1), "sm mut");
    });
    if (f < 12) {
      const before = load(reqs.slice(0, round * 3));
      reqs.slice(round * 3, round * 3 + 3).forEach((k, m) => {
        const s = partition(k);
        const top = BASE - before[s] * UNIT - 8;
        g += dot(
          pt(
            [ox + BX[1] + (m - 1) * 24, 46],
            [ox + BX[s] + (reqs[0] === reqs[1] ? (m - 1) * 14 : 0), top],
            t
          )
        );
      });
    }
  };
  panel(0, "키 = 고객 ID", REQ_CUSTOMER);
  panel(340, "키 = 주문일", REQ_DATE);
  return g;
}

function query(f: number): string {
  const hit = partition(7);
  const p = clamp(f / 6);
  const arr = p >= 1;
  const py = (i: number) => 30 + i * 80;
  let g =
    rect(16, 60, 150, 32, "cmp") +
    text(91, 81, "파티션 키 조회", "b hot") +
    rect(16, 150, 150, 32, "box") +
    text(91, 171, "다른 속성 조회", "b");
  for (let i = 0; i < N; i++) {
    const lit = arr && i === hit;
    g +=
      rect(420, py(i), 220, 52, lit ? "cmp" : "box", 8) +
      text(530, py(i) + 31, "파티션 " + (i + 1), "b" + (lit ? " hot" : ""));
  }
  if (arr) {
    g += text(91, 108, "접근 " + touched(true) + "개", "b hot");
    g += text(91, 198, "접근 " + touched(false) + "개", "b hot");
  }
  if (!arr && f > 0) {
    g += dot(pt([166, 76], [418, py(hit) + 26], p));
    for (let i = 0; i < N; i++)
      g += dot(pt([166, 166], [418, py(i) + 26], p), "bluebox");
  }
  if (arr) g += arrow(168, 76, 418, py(hit) + 26, "wire hot");
  if (arr)
    for (let i = 0; i < N; i++)
      g += arrow(168, 166, 418, py(i) + 26, "wire blue");
  return g;
}

export const viz: NetViz = {
  title: "수직 확장에서 샤딩, 파티션 키까지",
  label:
    "관계형은 수직 확장, 읽기 복제본, 샤딩으로 늘리고 NoSQL 은 파티션 키로 나누며 키가 쏠리면 핫스팟이 생기는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const steps = (n: number, fn: (f: number) => string) =>
      Array.from({ length: n }, (_, f) => fn(f));
    return [
      mk(steps(17, single), "요청이 몰리면 서버 사양부터 키웁니다(수직 확장)."),
      mk(
        steps(14, replicas),
        "읽기는 복제본으로 나누지만 쓰기는 기본 서버 하나가 받습니다."
      ),
      mk(
        steps(14, shards),
        "샤딩은 쓰기를 나누는 대신 샤드를 가로지르는 조인과 트랜잭션을 직접 책임집니다."
      ),
      mk(
        steps(13, keys),
        "파티션 키가 분산되면 요청도 고르게 나뉘고, 쏠리면 핫스팟이 생깁니다."
      ),
      mk(
        steps(8, query),
        "이 예시에서 파티션 키로 묻는 질의는 파티션 1개, 키 밖 속성 질의는 3개를 모두 봅니다."
      ),
    ];
  },
};
