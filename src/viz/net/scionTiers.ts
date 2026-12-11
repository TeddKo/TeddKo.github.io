import {
  circle,
  line,
  moveAlong,
  path,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const TIERS = ["daemon", "cache", "server", "storage"];

/** 계층 건너뛰기 없이 위에서 아래로 한 칸씩 내려간다. hit 은 처음으로 객체를 가진 계층 번호. */
export const route = (hit: number) =>
  Array.from({ length: hit + 1 }, (_, i) => i);

const BOX = [
  { x: 115, w: 110, n: "daemon", s: "노드마다" },
  { x: 265, w: 110, n: "cache", s: "리전마다" },
  { x: 415, w: 100, n: "server", s: "권위 있는 쪽" },
  { x: 560, w: 100, n: "", s: "" },
];
const CX = BOX.map(b => b.x + b.w / 2);
const Y = 110;

type Opt = {
  chips?: [number, number, string][];
  hl?: number;
  lab?: Record<number, string>;
  has?: number;
  fill?: number[];
  extra?: string;
  head?: string;
};

const gridXY = (i: number, c: number): [number, number] => {
  const b = BOX[i];
  const pitch = (b.w - 8) / 20;
  return [b.x + 4 + (c % 20) * pitch, 168 + Math.floor(c / 20) * 7];
};

function draw(o: Opt): string {
  let g = text(340, 22, o.head ?? "", "h hot");
  g += line(80, Y, 560, Y, "wire faint");
  g += rect(10, 85, 70, 50, "box", 6) + text(45, 114, "작업", "b");
  BOX.forEach((b, i) => {
    g += rect(b.x, 75, b.w, 70, o.hl === i ? "cmp" : "box", 8);
    if (i < 3) {
      g += text(CX[i], 96, b.n, "b") + text(CX[i], 160, b.s, "sm mut");
      for (let k = 0; k < 3; k++)
        g += rect(
          b.x + 12 + k * 20,
          124,
          12,
          12,
          o.has === i && k === 2 ? "bluebox" : "off",
          3
        );
    } else {
      g +=
        text(CX[3], 96, "Spanner", "b") +
        text(CX[3], 160, "클라우드 스토리지", "sm mut");
      if (o.has === 3) g += rect(CX[3] - 6, 132, 12, 8, "bluebox", 2);
    }
    const l = o.lab?.[i];
    if (l) g += text(CX[i], 66, l, l === "있음" ? "sm hot b" : "sm mut");
    const n = o.fill?.[i];
    if (n !== undefined && i < 3) {
      const w = (b.w - 8) / 20 - 1.2;
      for (let c = 0; c < 100; c++) {
        const [x, y] = gridXY(i, c);
        const k =
          c < Math.min(n, 99)
            ? "bluebox"
            : c === 99 && n >= 100
              ? "act"
              : "off";
        g += rect(x, y, w, 5, k, 1);
      }
      if (n >= 99) g += text(CX[i], 218, "적중률 99% 넘음", "sm b");
    }
  });
  g += o.extra ?? "";
  for (const [x, y, k] of o.chips ?? [])
    g += circle(x, y, k === "q" ? 5 : 6, k === "q" ? "bluebox" : "act");
  return g;
}

const pos = (pts: [number, number][], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as [number, number]);

/** 요청이 hit 계층까지 내려갔다가 같은 길로 응답이 돌아온다. */
function lookup(hit: number, head: string, has: number): string[] {
  const go = pos(
    [
      [82, Y],
      [CX[hit], Y],
    ],
    5
  );
  const back = pos(
    [
      [CX[hit], Y],
      [82, Y],
    ],
    5
  );
  const lab = (x: number, done: boolean) => {
    const o: Record<number, string> = {};
    for (let i = 0; i < hit && i < 3; i++)
      if (x > BOX[i].x + BOX[i].w) o[i] = "없음";
    if (done && hit < 3) o[hit] = "있음";
    if (done && hit === 3) o[3] = "읽음";
    return o;
  };
  return [
    ...go.map((p, k) =>
      draw({
        head,
        chips: [[p[0], p[1], "q"]],
        lab: lab(p[0], k === go.length - 1),
        hl: k === go.length - 1 ? hit : -1,
        has,
      })
    ),
    ...back.map(p =>
      draw({
        head,
        chips: [[p[0], p[1], "r"]],
        lab: lab(1e3, true),
        hl: hit,
        has,
      })
    ),
  ];
}

function skip(): string[] {
  const arc = path("M170 75 L170 40 L465 40 L465 75", "wire hot dash");
  const X =
    line(313, 33, 327, 47, "wire hot") + line(313, 47, 327, 33, "wire hot");
  return pos(
    [
      [82, Y],
      [CX[1], Y],
      [CX[2], Y],
    ],
    9
  ).map(p =>
    draw({
      head: "한 칸씩만, 건너뛰기 금지",
      chips: [[p[0], p[1], "q"]],
      hl: BOX.findIndex(b => p[0] >= b.x && p[0] <= b.x + b.w),
      extra: arc + X,
    })
  );
}

/** 계층마다 요청 100개 중 99개를 처리하고 1개만 다음 계층으로 내려간다. */
function hitRate(): string[] {
  const out: string[] = [];
  const head = "요청 100개 기준";
  for (let i = 0; i < 3; i++) {
    const done = [0, 1, 2].map(j => (j < i ? 100 : 0));
    for (const n of [33, 66, 99])
      out.push(
        draw({ head, hl: i, fill: done.map((d, j) => (j === i ? n : d)) })
      );
    const fill = done.map((d, j) => (j === i ? 100 : d));
    const [sx, sy] = gridXY(i, 99);
    pos(
      [
        [sx, sy + 2.5],
        [BOX[i + 1].x - 2, 125],
      ],
      2
    ).forEach(p =>
      out.push(draw({ head, hl: i, fill, chips: [[p[0], p[1], "q"]] }))
    );
  }
  return out;
}

export const viz: NetViz = {
  title: "daemon, cache, server 가 같은 RPC 에 답합니다",
  label:
    "요청이 daemon, cache, server 순으로 한 칸씩 내려가 객체가 있는 계층에서 답하고, 계층 건너뛰기는 막히며, 각 계층이 요청 100개 중 99개 넘게 처리하는 구조",
  W: 680,
  H: 226,
  scenes(): Scene[] {
    const mk = (caption: string, steps: string[]): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    return [
      mk(
        "노드의 daemon 에 객체가 있으면 daemon 이 바로 답합니다.",
        lookup(0, "daemon 에 있음", 0)
      ),
      mk(
        "daemon 에 없으면 리전의 cache 가 답합니다.",
        lookup(1, "cache 에 있음", 1)
      ),
      mk(
        "요청이 cache 를 지나 server 까지 내려가 저장소에서 읽어 옵니다.",
        lookup(3, "server 가 읽음", 3)
      ),
      mk(
        "요청은 daemon, cache, server 를 한 칸씩 지나고, daemon 에서 server 로 건너뛰는 호는 막혀 있습니다.",
        skip()
      ),
      mk(
        "계층마다 칸 100개 중 99개가 그 자리에서 처리되고 1개만 아래 계층으로 내려갑니다.",
        hitRate()
      ),
    ];
  },
};
