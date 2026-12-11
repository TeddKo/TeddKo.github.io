import {
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const MERGES = { may: 2500, sep: 30000, dot: 2500 };
export const CHECKOUTS_PER_DAY = 25_000_000;
export const WORKING_COPY_GB = 25;
export const PB_PER_DAY = (CHECKOUTS_PER_DAY * WORKING_COPY_GB) / 1_000_000;

const N = 12;
const X0 = 140;
const X1 = 510;

/** 길이 가중 꺾은선 위의 위치. u 는 0~1. */
function along(pts: [number, number][], u: number): [number, number] {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = u * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const f = len[k] ? Math.min(1, d / len[k]) : 1;
  return [lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)];
}

const SV = { x: 30, y: 84, w: 100, h: 90 };
const server = () =>
  rect(SV.x, SV.y, SV.w, SV.h, "cmp", 8) +
  text(SV.x + SV.w / 2, SV.y + 34, "main", "b") +
  text(SV.x + SV.w / 2, SV.y + 54, "히스토리", "sm mut") +
  text(SV.x + SV.w / 2, SV.y + 70, "100 GB 근접", "sm mut");

function merges(t: number): string {
  const lanes = [
    {
      y: 92,
      label: "2026년 5월",
      n: MERGES.may / MERGES.dot,
      note: "하루 약 2,500건",
      p: 0.2,
    },
    {
      y: 172,
      label: "2026년 9월",
      n: MERGES.sep / MERGES.dot,
      note: "하루 3만 건 이상",
      p: 0,
    },
  ];
  let g = "";
  for (const l of lanes) {
    g += text(20, l.y + 4, l.label, "b", "start");
    g += line(X0, l.y, X1, l.y, "wire faint");
    g +=
      rect(520, l.y - 20, 80, 40, "box", 6) + text(560, l.y + 4, "main", "b");
    g += text(325, l.y - 16, l.note, "sm mut");
    for (let i = 0; i < l.n; i++) {
      const u = (i / l.n + l.p + t * 0.5) % 1;
      g += circle(lerp(X0, X1 - 6, u), l.y, 5, "act");
    }
  }
  return (
    g +
    circle(230, 238, 5, "act") +
    text(242, 242, "점 1개 ≈ 2,500건", "sm mut", "start")
  );
}

const CL = [0, 1, 2].map(i => 36 + i * 62);

function checkouts(d: number, b: number, m: number): string {
  let g = text(490, 22, "CI 체크아웃 하루 약 2,500만 번", "h");
  for (const y of CL) g += line(SV.x + SV.w, 129, 330, y + 22, "wire faint");
  g += server();
  for (const y of CL) {
    g +=
      rect(330, y, 320, 44, "box", 6) + text(342, y + 27, "CI", "b", "start");
    g += text(450, y + 16, "압축 사본 25 GB 초과", "sm mut", "start");
    g += rect(450, y + 22, 180, 12, "panel", 3);
    if (b > 0) g += rect(450, y + 22, 180 * b, 12, "bluebox", 3);
  }
  if (b === 0)
    for (const y of CL) {
      const [x, yy] = along(
        [
          [SV.x + SV.w, 129],
          [330, y + 22],
        ],
        d
      );
      g += circle(x, yy, 6, "act");
    }
  g +=
    text(30, 247, "git 트래픽", "sm mut", "start") +
    rect(120, 237, 300, 14, "panel", 3);
  if (m > 0) g += rect(120, 237, 300 * m, 14, "act", 3);
  if (m >= 1)
    g += text(430, 249, "그대로면 하루 600 PB 초과(계산)", "b hot", "start");
  return g;
}

const MY = [0, 1, 2, 3, 4, 5].map(i => 38 + i * 34);
const CY = [80, 135, 190];

function mirrors(s: number): string {
  let g =
    text(250, 24, "내부 git 미러", "b") +
    text(250, 252, "한창일 때 수백 대", "sm mut");
  for (const y of MY)
    g +=
      line(130, 129, 215, y + 20, "wire faint") +
      line(285, y + 20, 330, y + 20, "wire faint");
  g += line(330, MY[0] + 20, 330, MY[5] + 20, "wire faint");
  for (const y of CY) g += line(330, y, 438, y, "wire faint");
  g += server();
  const dots: [number, number][] = [];
  const on = new Set<number>();
  MY.forEach((y, j) => {
    for (const wave of [0, 1]) {
      const u = (s - j - wave * 6) / 6;
      if (u <= 0 || u >= 1) continue;
      const c = CY[(j + wave) % 3];
      const p = along(
        [
          [130, 129],
          [215, y + 20],
          [285, y + 20],
          [330, y + 20],
          [330, c],
          [438, c],
        ],
        u
      );
      dots.push(p);
      if (p[0] > 215 && p[0] < 285) on.add(j);
    }
  });
  MY.forEach(
    (y, j) => (g += rect(215, y, 70, 26, on.has(j) ? "cmp" : "box", 5))
  );
  for (const y of CY)
    g +=
      rect(440, y - 20, 200, 40, "box", 6) +
      text(540, y + 4, "CI 체크아웃", "b");
  for (const [x, y] of dots) g += circle(x, y, 5, "act");
  for (const y of MY) g += text(250, y + 11, "미러", "sm");
  return g;
}

function seed(t: number): string {
  const Y = 120;
  const main = lerp(300, 560, t);
  const sd = lerp(250, 285, t);
  let g = line(110, Y, 580, Y, "wire faint");
  for (let x = 120; x <= main; x += 20)
    g += rect(x - 3, Y - 10, 6, 20, x <= sd ? "bluebox" : "off", 2);
  g += text(main, Y - 24, "main 끝", "b hot");
  g += circle(main, Y, 8, "act");
  g +=
    rect(sd - 8, Y + 22, 16, 16, "bluebox", 3) +
    text(sd, Y + 54, "seed", "b") +
    text(sd, Y + 70, "blob 스토리지", "sm mut");
  g +=
    line(sd, 202, main, 202, "wire hot") +
    line(sd, 196, sd, 208, "wire hot") +
    line(main, 196, main, 208, "wire hot");
  g += text((sd + main) / 2, 224, "main 끝과의 거리", "sm hot");
  g += text(20, Y + 4, "main 히스토리", "sm mut", "start");
  return g;
}

export const viz: NetViz = {
  title: "git 그대로는 체크아웃이 늘수록 사본이 오갑니다",
  label:
    "하루 머지가 2,500건에서 3만 건 이상으로 늘고, 25 GB 초과 압축 사본을 그대로 가져오면 하루 600 PB 초과로 계산하며, 미러와 seed 로 우회하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const mk = (caption: string, steps: string[]): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    return [
      mk(
        "5월 줄은 점이 드문드문, 9월 줄은 12배 촘촘하게 main 으로 흘러 듭니다.",
        tween(N, merges)
      ),
      mk(
        "서버에서 CI 로 점이 내려가 사본 막대가 차고, 아래 git 트래픽 막대가 끝까지 찹니다.",
        [
          ...tween(4, d => checkouts(d, 0, 0)),
          ...tween(5, b => checkouts(1, b, 0)),
          ...tween(3, m => checkouts(1, 1, m)),
        ]
      ),
      mk(
        "점이 서버에서 미러를 거쳐 CI 체크아웃으로 흘러갑니다.",
        tween(N, i => mirrors(i * N))
      ),
      mk(
        "main 끝이 앞으로 나가는 동안 seed 와의 거리가 벌어집니다.",
        tween(N, seed)
      ),
    ];
  },
};
