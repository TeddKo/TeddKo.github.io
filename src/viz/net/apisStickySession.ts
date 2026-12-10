import {
  arrow,
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Srv = {
  cls: string;
  tag: string;
  tagCls?: string;
  chip?: boolean;
  bar?: number;
};
type Dot = { x: number; y: number; cls: string; cookie?: boolean };

const SY = [24, 110, 196];
const SX = 330;
const CX = 102;
const CY = 132;
const LX = 242;
const MAXBAR = 84;
const idle: Srv = { cls: "box", tag: "" };
const sy = (i: number) => SY[i] + 26;

/** 서버 i 까지 클라이언트에서 LB 를 지나 날아가는 경로. */
const toward = (i: number, back = false): [number, number][] => {
  const p: [number, number][] = [
    [CX, CY],
    [LX, CY],
    [SX - 2, sy(i)],
  ];
  return back ? p.reverse() : p;
};

function draw(
  srv: Srv[],
  target: number,
  store: boolean,
  dots: Dot[] = [],
  redis: { x: number; y: number } | null = null
): string {
  let g =
    rect(16, 112, 84, 40, "box", 6) +
    text(58, 137, "클라이언트", "b") +
    rect(150, 96, 90, 72, "box", 6) +
    text(195, 114, "로드 밸런서", "b") +
    arrow(102, CY, 148, CY, "wire faint");
  srv.forEach((s, i) => {
    g += rect(SX, SY[i], 120, 52, s.cls, 6);
    g += text(SX + 14, SY[i] + 22, "S" + (i + 1), "b", "start");
    if (s.chip) {
      g += rect(SX + 60, SY[i] + 8, 40, 18, "bluebox", 4);
      g += text(SX + 80, SY[i] + 21, "s1", "sm inv b");
    }
    if (s.bar !== undefined) {
      g += rect(SX + 14, SY[i] + 29, MAXBAR, 6, "panel", 3);
      if (s.bar > 0)
        g += rect(SX + 14, SY[i] + 29, MAXBAR * s.bar, 6, "act", 3);
    }
    if (s.tag)
      g += text(SX + 60, SY[i] + 46, s.tag, "sm " + (s.tagCls ?? "mut"));
    g += arrow(
      LX + 2,
      CY,
      SX - 2,
      sy(i),
      i === target ? "wire hot" : "wire faint dash"
    );
    if (store) g += arrow(452, sy(i), 528, 136, "wire blue");
  });
  if (store) {
    g += rect(530, 112, 124, 74, "bluebox", 6);
    g += text(592, 133, "Redis", "b inv");
    g += text(592, 150, "공유 세션 저장소", "sm inv");
    if (redis)
      g +=
        rect(redis.x - 18, redis.y - 9, 36, 18, "box", 4) +
        text(redis.x, redis.y + 4, "s1", "sm b");
  }
  for (const d of dots) {
    g += circle(d.x, d.y, 6, d.cls);
    if (d.cookie)
      g +=
        rect(d.x - 16, d.y + 10, 32, 15, "cmp", 4) +
        text(d.x, d.y + 21, "쿠키", "sm hot b");
  }
  return g;
}

const fly = (
  p: [number, number][],
  n: number,
  cls: string,
  cookie = false
): Dot[] => moveAlong(p, n, (x, y) => ({ x, y, cls, cookie }));

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});

export const viz: NetViz = {
  title: "세션 고정과 공유 세션 저장소",
  label:
    "서버 메모리 세션이 다른 서버에서는 보이지 않는 문제, 쿠키 기반 세션 고정과 그 한계, Redis 공유 저장소로 서버를 상태 없이 만드는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const own: Srv[] = [
      { cls: "cmp", tag: "세션 s1", tagCls: "hot", chip: true },
      idle,
      idle,
    ];
    const none: Srv[] = [{ cls: "box", tag: "", chip: true }, idle, idle];
    const s1 = (s: Srv[], ...o: Partial<Srv>[]) =>
      s.map((x, i) => ({ ...x, ...(o[i] ?? {}) }));

    const a = [
      ...fly(toward(0), 6, "bluebox").map(d =>
        draw([{ cls: "box", tag: "" }, idle, idle], 0, false, [d])
      ),
      draw([{ cls: "cmp", tag: "", chip: true }, idle, idle], 0, false),
      draw(own, 0, false),
    ];

    const b = [
      ...fly(toward(1), 5, "bluebox").map(d => draw(none, 1, false, [d])),
      draw(
        s1(none, {}, { cls: "cmp", tag: "세션 없음", tagCls: "hot" }),
        1,
        false
      ),
      ...fly(toward(1, true), 3, "act").map(d =>
        draw(s1(none, {}, { tag: "세션 없음", tagCls: "hot" }), 1, false, [d])
      ),
    ];

    const c: string[] = [];
    const pa = fly(toward(0), 6, "bluebox", true);
    for (let f = 0; f < 8; f++) {
      const ds = [pa[Math.min(f, 5)]];
      if (f >= 2) ds.push(pa[f - 2]);
      const bar = f >= 7 ? 1 : f >= 5 ? 0.5 : 0;
      c.push(
        draw(
          [
            { cls: "cmp", tag: "", chip: true, bar },
            { cls: "box", tag: "", bar: 0 },
            { cls: "box", tag: "", bar: 0 },
          ],
          0,
          false,
          ds
        )
      );
    }
    c.push(
      draw(
        [
          {
            cls: "cmp",
            tag: "S1 만 처리",
            tagCls: "hot b",
            chip: true,
            bar: 1,
          },
          { cls: "box", tag: "", bar: 0 },
          { cls: "box", tag: "", bar: 0 },
        ],
        0,
        false
      )
    );

    const d: string[] = [];
    const drop = moveAlong(
      [
        [SX + 80, SY[0] + 17],
        [SX + 150, SY[0] + 17],
      ],
      3,
      (x, y) => ({ x, y })
    );
    for (const p of drop)
      d.push(
        draw(
          [{ cls: "cmp", tag: "종료 · 배포", tagCls: "hot" }, idle, idle],
          0,
          false
        ) + circle(p.x, p.y, 7, "bluebox")
      );
    const gone = { cls: "off", tag: "세션 소실", tagCls: "hot b" } as Srv;
    d.push(
      ...fly(toward(0), 3, "bluebox", true).map(x =>
        draw(
          [{ cls: "off", tag: "종료 · 배포", tagCls: "hot" }, idle, idle],
          0,
          false,
          [x]
        )
      )
    );
    d.push(
      ...fly(toward(0, true), 3, "act", true).map(x =>
        draw([gone, idle, idle], 0, false, [x])
      )
    );
    d.push(draw([gone, idle, idle], 0, false));

    const e: string[] = [];
    const st: Srv[] = [0, 1, 2].map(() => ({ cls: "box", tag: "상태 없음" }));
    const live = (t: number, k: number): Srv[] =>
      st.map((s, i) =>
        i === t ? { ...s, cls: "cmp", tag: k ? "세션 읽음" : "상태 없음" } : s
      );
    const rd = { x: 592, y: 168 };
    for (const t of [1, 0]) {
      e.push(
        ...fly(toward(t), 4, "bluebox").map(x => draw(st, t, true, [x], rd))
      );
      e.push(
        ...fly(
          [
            [452, sy(t)],
            [528, 136],
          ],
          3,
          "box"
        ).map(x => draw(live(t, 0), t, true, [x], rd))
      );
      const back = moveAlong(
        [
          [592, 168],
          [560, 160],
          [470, sy(t)],
        ],
        3,
        (x, y) => ({ x, y })
      );
      for (const p of back) e.push(draw(live(t, 0), t, true, [], p));
      e.push(draw(live(t, 1), t, true, [], rd));
    }
    return [
      scene(a, "로그인 세션을 서버 메모리에 두면 그 세션은 S1 만 압니다."),
      scene(
        b,
        "다음 요청이 S2 로 가면 그 서버 메모리에는 세션이 없어 되돌아옵니다."
      ),
      scene(c, "쿠키가 붙은 요청은 계속 S1 로 갑니다."),
      scene(d, "고정된 서버가 배포로 내려가면 세션도 같이 사라집니다."),
      scene(
        e,
        "Redis 같은 공유 저장소에 세션을 두면 어느 서버로 가도 같은 세션이 읽힙니다."
      ),
    ];
  },
};
