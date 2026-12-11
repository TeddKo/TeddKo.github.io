import {
  circle,
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const DIRS = ["app", "core", "feature-a", "feature-b"];
export const FILES = DIRS.flatMap(d => [1, 2, 3].map(i => d + "/f" + i));
export const CONE = ["feature-a"];

/** cone 모드: 지정한 디렉터리 안의 파일만 디스크에 쓴다. */
export const sparseWritten = (files: string[], cone: string[]) =>
  files.filter(f => cone.includes(f.split("/")[0]));

const CB = 45;
const SB = 465;
const cmP = (b: number, i: number): [number, number] => [b + i * 30, 66];
const trP = (b: number, i: number): [number, number] => [b + i * 44, 104];
const blP = (b: number, j: number): [number, number] => [
  b + 18 + (j % 3) * 50,
  146 + (j >= 3 ? 24 : 0),
];
const wtP = (i: number): [number, number] => [150 + i * 44, 200];
const lerpP = (
  a: [number, number],
  b: [number, number],
  u: number
): [number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const clamp = (u: number) => Math.max(0, Math.min(1, u));

type Chip = { p: [number, number]; kind: "c" | "t" | "b" | "q" };
type S = {
  head?: string;
  cm: number;
  tr: number;
  bl: number[];
  wt: number;
  chips?: Chip[];
  meter?: number;
  hl?: number[];
  tag?: string;
  wtHl?: boolean;
  clock?: number;
};

function chipSvg(c: Chip): string {
  if (c.kind === "c") return circle(c.p[0], c.p[1], 7, "act");
  if (c.kind === "q") return circle(c.p[0], c.p[1], 5, "bluebox");
  return rect(
    c.p[0] - (c.kind === "t" ? 13 : 19),
    c.p[1] - 7,
    c.kind === "t" ? 26 : 38,
    14,
    "act",
    c.kind === "t" ? 3 : 7
  );
}

function draw(s: S): string {
  let g =
    rect(20, 36, 300, 190, "panel", 8) +
    rect(440, 36, 220, 190, "panel", 8) +
    line(322, 130, 438, 130, "wire faint");
  let tx =
    text(32, 52, "내 저장소", "sm mut", "start") +
    text(452, 52, "서버 (promisor remote)", "sm mut", "start");
  for (let i = 0; i < 3; i++) {
    g += circle(...cmP(SB, i), 7, "box");
    g += rect(trP(SB, i)[0] - 13, 97, 26, 14, "box", 3);
    const [cx, cy] = cmP(CB, i);
    g += i < s.cm ? circle(cx, cy, 7, "box") : circle(cx, cy, 7, "soft");
    const [tx0, ty] = trP(CB, i);
    g += rect(tx0 - 13, ty - 7, 26, 14, i < s.tr ? "box" : "soft", 3);
  }
  for (let j = 0; j < 6; j++) {
    const [sx, sy] = blP(SB, j);
    g += rect(
      sx - 19,
      sy - 7,
      38,
      14,
      s.hl?.includes(j) ? "cmp" : "bluebox",
      7
    );
    const [bx, by] = blP(CB, j);
    g += rect(bx - 19, by - 7, 38, 14, s.bl.includes(j) ? "box" : "soft", 7);
  }
  for (const [x, a] of [
    [250, "start"],
    [612, "start"],
  ] as const)
    tx +=
      text(x, 85, "commit", "sm mut", a) +
      text(x, 124, "tree", "sm mut", a) +
      text(x, 161, "blob", "sm mut", a);
  g += rect(45, 186, 240, 30, s.wtHl ? "cmp" : "box", 6);
  tx += text(52, 205, "작업 트리", "sm b", "start");
  for (let i = 0; i < 3; i++) {
    const [x, y] = wtP(i);
    g += rect(x - 17, y - 7, 34, 14, i < s.wt ? "box" : "soft", 4);
  }
  if (s.head) tx += text(340, 24, s.head, "sm mono b");
  if (s.tag) tx += text(380, 118, s.tag, "sm hot b");
  if (s.meter !== undefined) {
    tx += text(20, 250, "네트워크 대기", "sm mut", "start");
    g += rect(120, 240, 320, 12, "panel", 3);
    if (s.meter > 0) g += rect(120, 240, 320 * s.meter, 12, "act", 3);
  }
  if (s.clock !== undefined) {
    const a = s.clock * Math.PI * 1.5 - Math.PI / 2;
    const hx = 380 + 10 * Math.cos(a);
    const hy = 196 + 10 * Math.sin(a);
    g +=
      circle(380, 196, 16, "box") +
      line(380, 196, hx, hy, "wire hot") +
      circle(hx, hy, 3, "act");
    tx += text(380, 226, "백그라운드 유지보수", "sm mut");
  }
  for (const c of s.chips ?? []) g += chipSvg(c);
  return g + tx;
}

function clone(head = "git clone --filter=blob:none", n = 8): string[] {
  return tween(n, t => {
    const chips: Chip[] = [];
    let cm = 0;
    let tr = 0;
    for (let m = 0; m < 6; m++) {
      const u = clamp(t * 1.6 - m * 0.12);
      const c = m < 3;
      const i = c ? m : m - 3;
      const a = c ? cmP(SB, i) : trP(SB, i);
      const b = c ? cmP(CB, i) : trP(CB, i);
      if (u >= 1) c ? cm++ : tr++;
      else if (u > 0) chips.push({ p: lerpP(a, b, u), kind: c ? "c" : "t" });
    }
    return draw({ head, cm, tr, bl: [], wt: 0, chips });
  });
}

function checkout(): string[] {
  const base = { cm: 3, tr: 3 };
  const q = tween(2, t =>
    draw({
      ...base,
      bl: [],
      wt: 0,
      chips: [{ p: lerpP([322, 130], [436, 130], t), kind: "q" }],
      hl: [0, 1, 2],
      tag: "한 번에",
    })
  );
  const r = tween(4, t =>
    draw({
      ...base,
      bl: [],
      wt: 0,
      hl: [0, 1, 2],
      tag: "한 번에",
      chips: [0, 1, 2].map(j => ({
        p: lerpP(blP(SB, j), blP(CB, j), t),
        kind: "b" as const,
      })),
    })
  );
  const w = tween(3, t =>
    draw({
      ...base,
      bl: [0, 1, 2],
      wt: t < 1 ? 0 : 3,
      chips:
        t < 1
          ? [0, 1, 2].map(j => ({
              p: lerpP(blP(CB, j), wtP(j), t),
              kind: "b" as const,
            }))
          : [],
    })
  );
  return [...q, ...r, ...w];
}

function onDemand(): string[] {
  const out: string[] = [];
  for (let j = 3; j < 6; j++) {
    const k = j - 3;
    const have = Array.from({ length: j }, (_, i) => i);
    const s = { cm: 3, tr: 3, wt: 3 };
    for (const [u, m] of [
      [0.35, 0.1],
      [0.85, 0.3],
    ])
      out.push(
        draw({
          ...s,
          bl: have,
          hl: [j],
          chips: [{ p: lerpP([322, 130], [436, 130], u), kind: "q" }],
          meter: (k + m) / 3,
        })
      );
    out.push(
      draw({
        ...s,
        bl: have,
        hl: [j],
        chips: [{ p: lerpP(blP(SB, j), blP(CB, j), 0.5), kind: "b" }],
        meter: (k + 0.65) / 3,
      })
    );
    out.push(draw({ ...s, bl: [...have, j], meter: (k + 1) / 3 }));
  }
  return out;
}

const DX = [30, 190, 350, 510];

function sparse(): string[] {
  const written = sparseWritten(FILES, CONE).length;
  const frame = (n: number, dot: [number, number] | null) => {
    let g = rect(DX[2] + 8, 14, 124, 28, "cmp", 6);
    let tx = text(DX[2] + 70, 32, "cone: feature-a", "sm mono b");
    DIRS.forEach((d, i) => {
      g += rect(DX[i], 60, 140, 110, "panel", 8);
      tx += text(DX[i] + 70, 80, d + "/", "b");
      for (let k = 0; k < 3; k++) {
        const on = d === CONE[0] && k < n;
        g += rect(DX[i] + 50, 92 + k * 24, 40, 16, on ? "act" : "off", 5);
      }
    });
    const done = Math.min(n, written);
    tx += text(20, 210, "디스크에 쓴 파일", "sm mut", "start");
    g += rect(150, 200, 300, 12, "panel", 3);
    if (done > 0)
      g += rect(150, 200, (300 * done) / FILES.length, 12, "bluebox", 3);
    tx += text(466, 211, done + " / " + FILES.length, "sm b", "start");
    return g + (dot ? circle(dot[0], dot[1], 6, "act") : "") + tx;
  };
  const out: string[] = [];
  for (let k = 0; k < 3; k++) {
    const target: [number, number] = [DX[2] + 70, 100 + k * 24];
    out.push(frame(k, lerpP([DX[2] + 70, 42], target, 0.5)));
    out.push(frame(k, lerpP([DX[2] + 70, 42], target, 0.85)));
    out.push(frame(k + 1, null));
  }
  return out;
}

function scalar(): string[] {
  const s = { cm: 3, tr: 3, bl: [] as number[], wt: 0, tag: "cone 켜짐" };
  return [
    ...clone("scalar clone", 5),
    ...[0, 1, 1].map((k, i) =>
      draw({
        ...s,
        head: "scalar clone",
        tag: i ? s.tag : undefined,
        wtHl: i > 0 && k > 0,
      })
    ),
    ...tween(6, t =>
      draw({ ...s, head: "scalar clone", wtHl: true, clock: t })
    ),
  ];
}

export const viz: NetViz = {
  title:
    "partial clone 은 받는 범위를, sparse-checkout 은 쓰는 범위를 줄입니다",
  label:
    "partial clone 으로 clone 때 blob 을 건너뛰고, 체크아웃에서 필요한 blob 을 한 번에, 없는 객체는 하나씩 받으며, sparse-checkout 이 지정한 디렉터리만 디스크에 쓰고, scalar clone 이 이를 묶는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const mk = (caption: string, steps: string[]): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    return [
      mk(
        "서버에서 commit 과 tree 칩만 내 저장소로 내려오고 blob 은 서버에 남습니다.",
        clone()
      ),
      mk(
        "체크아웃에서는 필요한 blob 세 개가 한 번에 내려와 작업 트리로 들어갑니다.",
        checkout()
      ),
      mk(
        "필요해진 blob 은 하나씩 요청이 오가고, 그때마다 네트워크 대기 막대가 찹니다.",
        onDemand()
      ),
      mk(
        "예시로 feature-a 만 지정하면 파일 12개 중 그 디렉터리의 3개만 디스크에 씁니다.",
        sparse()
      ),
      mk(
        "scalar clone 에서 commit 과 tree 칩만 내려오고, cone 이 켜지고, 유지보수 시계가 돕니다.",
        scalar()
      ),
    ];
  },
};
