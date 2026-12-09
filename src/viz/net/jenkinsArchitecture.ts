import {
  arrow,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

/** built-in 노드(controller 안)의 executor 수. 문서는 여기서 빌드를 돌리지 않기를 권한다. */
export const BUILT_IN_EXECUTORS = 0;
export const AGENTS = [
  { name: "agent: Linux", sub: "안드로이드 빌드", executors: 2 },
  { name: "agent: macOS", sub: "iOS 빌드", executors: 1 },
  { name: "agent: Windows", sub: "윈도우 머신", executors: 1 },
] as const;
export const HOME = ["설정", "job 정의", "빌드 기록", "plugins/*.jpi"] as const;

const AY = [30, 86, 142];
const SLOTS = AGENTS.flatMap((a, i) =>
  Array.from({ length: a.executors }, (_, k) => ({
    x: 560 + k * 32,
    y: AY[i] + 12,
    ay: AY[i],
  }))
);
const slotC = (i: number): [number, number] => [
  SLOTS[i].x + 12,
  SLOTS[i].y + 12,
];
const qC = (i: number): [number, number] => [152 + i * 30, 72];
const BI: [number, number] = [206, 108];
const lane = (i: number): [number, number][] => [
  [548, SLOTS[i].ay + 44],
  [345, SLOTS[i].ay + 44],
];
const HOME_ROW = [
  [138, 174],
  [224, 174],
  [138, 198],
  [224, 198],
];

type St = {
  head: string;
  chips: { n: number; x: number; y: number }[];
  fill: (string | null)[];
  lab: number[];
  done: boolean;
  ctl: boolean;
  biHit: boolean;
  homeHot: boolean;
  backup: boolean;
  dots: [number, number][];
};

const base = (head: string): St => ({
  head,
  chips: [],
  fill: [null, null, null, null],
  lab: [1, 2, 3, 4],
  done: false,
  ctl: false,
  biHit: false,
  homeHot: false,
  backup: false,
  dots: [],
});

function draw(s: St): string {
  let g = text(340, 18, s.head, "b");
  g +=
    rect(130, 30, 180, 100, "panel", 8) + rect(130, 150, 180, 78, "panel", 8);
  AGENTS.forEach((_, i) => (g += rect(400, AY[i], 250, 48, "panel", 8)));
  g += arrow(70, 72, 129, 72, s.ctl ? "wire hot" : "wire");
  g += text(100, 62, "webhook", "sm mut");
  AGENTS.forEach((_, i) => (g += line(310, 80, 400, AY[i] + 24, "wire faint")));
  g += arrow(310, 192, 519, 217, s.backup ? "wire hot" : "wire faint");
  s.chips.forEach(c => {
    g += rect(c.x - 11, c.y - 8, 22, 16, "act", 4);
    g += text(c.x, c.y + 4, "#" + c.n, "sm inv");
  });
  s.dots.forEach(([x, y]) => (g += rect(x - 5, y - 5, 10, 10, "bluebox", 2)));
  g += rect(10, 54, 60, 36, "box", 6) + text(40, 76, "Git 저장소", "sm b");
  g += text(220, 48, "controller", "b");
  g += rect(142, 92, 156, 30, s.biHit ? "cmp" : "box", 6);
  g += text(152, 111, "built-in", "sm b", "start");
  g += rect(BI[0] - 8, BI[1] - 8, 16, 16, "off", 3);
  g += text(
    292,
    111,
    "executor " + BUILT_IN_EXECUTORS,
    s.biHit ? "sm b hot" : "sm mut",
    "end"
  );
  AGENTS.forEach((a, i) => {
    g += text(410, AY[i] + 18, a.name, "b", "start");
    g += text(410, AY[i] + 32, a.sub, "sm mut", "start");
  });
  SLOTS.forEach((sl, i) => {
    const f = s.fill[i];
    g += rect(sl.x, sl.y, 24, 24, f ?? "off", 4);
    if (f) g += text(sl.x + 12, sl.y + 16, "#" + s.lab[i], "sm inv");
  });
  g += text(220, 166, "Jenkins Home", "b");
  HOME.forEach((h, i) => {
    g += rect(
      HOME_ROW[i][0],
      HOME_ROW[i][1],
      80,
      20,
      s.homeHot ? "cmp" : "box",
      4
    );
    g += text(HOME_ROW[i][0] + 40, HOME_ROW[i][1] + 14, h, "sm");
  });
  g += rect(520, 204, 130, 26, s.backup ? "cmp" : "box", 6);
  g += text(585, 221, "백업 저장소", "sm b");
  return g;
}

const P = (pts: [number, number][], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as [number, number]);
const sc = (caption: string, f: St[]): Scene => ({
  svg: draw(f[f.length - 1]),
  steps: f.map(draw),
  stepMs: 90,
  caption,
});
const all = (c: string | null) => [c, c, c, c];

export const viz: NetViz = {
  title: "webhook 한 번이 빌드가 되고 Jenkins Home 에 쌓이기까지",
  label:
    "webhook 이 controller 를 깨우고 빌드가 agent 의 executor 로 배정되는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const q4 = [0, 1, 2, 3].map(i => ({ n: i + 1, x: qC(i)[0], y: qC(i)[1] }));
    const wh = P(
      [
        [40, 72],
        [100, 72],
        [150, 72],
      ],
      6
    );
    const s1 = wh.map(([x, y], k) => ({
      ...base("push"),
      dots: [[x, y]] as [number, number][],
      ctl: k === wh.length - 1,
    }));
    const flights = q4.map((c, i) =>
      P(
        [
          [c.x, c.y],
          [330, 72],
          [345, SLOTS[i].ay + 44],
          ...lane(i).slice(0, 1),
          slotC(i),
        ],
        10
      )
    );
    const s2: St[] = [1, 2, 3, 4].map(n => ({
      ...base("build 4개"),
      chips: q4.slice(0, n),
      ctl: true,
    }));
    for (let k = 0; k < 10; k++)
      s2.push({
        ...base("build 4개"),
        ctl: true,
        chips: q4.map((c, i) => ({
          n: c.n,
          x: flights[i][k][0],
          y: flights[i][k][1],
        })),
      });
    s2.push({
      ...base("build 4개"),
      ctl: true,
      fill: all("act") as (string | null)[],
    });
    const busy = all("act");
    const c5 = { n: 5, x: qC(4)[0], y: qC(4)[1] };
    const bounce = P(
      [
        [c5.x, c5.y],
        [BI[0], BI[1] - 4],
        [c5.x, c5.y],
      ],
      10
    );
    const s3: St[] = [{ ...base("build 5"), fill: busy, chips: [c5] }];
    bounce.forEach(([x, y], k) =>
      s3.push({
        ...base("build 5"),
        fill: busy,
        chips: [{ n: 5, x, y }],
        biHit: k >= 3 && k <= 6,
      })
    );
    const dots = [0, 1, 2, 3].map(i =>
      P([slotC(i), ...lane(i), [264, 208]], 9)
    );
    const s4: St[] = [all("bluebox"), all("bluebox")].map(fill => ({
      ...base("완료"),
      fill,
      chips: [c5],
    }));
    for (let k = 0; k < 9; k++)
      s4.push({
        ...base("완료"),
        chips: [c5],
        dots: dots.map(d => d[k]),
        homeHot: k === 8,
      });
    const into = P(
      [qC(4), [330, 72], [345, SLOTS[0].ay + 44], lane(0)[0], slotC(0)],
      7
    );
    into.forEach(([x, y]) =>
      s4.push({ ...base("완료"), homeHot: true, chips: [{ n: 5, x, y }] })
    );
    s4.push({
      ...base("완료"),
      homeHot: true,
      fill: ["act", null, null, null],
      lab: [5, 2, 3, 4],
    });
    const bk = P(
      [
        [250, 190],
        [400, 205],
        [520, 217],
      ],
      9
    );
    const s5: St[] = bk.map(([x, y], k) => ({
      ...base("백업"),
      homeHot: true,
      dots: [[x, y]] as [number, number][],
      backup: k === 8,
    }));
    return [
      sc("저장소의 webhook 이 controller 를 깨웁니다.", s1),
      sc("controller 가 빌드 4개를 agent 의 executor 슬롯에 나눠 줍니다.", s2),
      sc(
        "built-in 노드는 executor 가 0 이라 빌드가 들어가지 못하고 되돌아옵니다.",
        s3
      ),
      sc(
        "빌드가 끝나면 슬롯이 비고 빌드 기록이 Jenkins Home 으로 모입니다.",
        s4
      ),
      sc("Jenkins Home 을 통째로 백업 저장소에 복사해 둡니다.", s5),
    ];
  },
};
