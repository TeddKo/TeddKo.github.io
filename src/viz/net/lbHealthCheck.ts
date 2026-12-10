import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const INTERVAL = 5;
export const UNHEALTHY = 3;
export const HEALTHY = 2;
export const USERS = 6;
/** S2 의 체크 주기별 응답. 첫 주기는 정상, 이후 장애, 마지막 두 번은 복구. */
export const PROBES = [true, false, false, false, true, true];
const BAD = ["", "503", "timeout", "503", "", ""];

export type St = { up: boolean; fail: number; ok: number };
export type Cycle = {
  n: number;
  pass: boolean[];
  st: St[];
  note: string[];
  reqs: number[];
  failed: number;
};

/** 연속 실패가 UNHEALTHY 에 닿으면 DOWN, DOWN 에서 연속 성공이 HEALTHY 에 닿으면 UP. */
export function step(s: St, pass: boolean): St {
  const fail = pass ? 0 : s.fail + 1;
  const ok = pass ? s.ok + 1 : 0;
  return { up: s.up ? fail < UNHEALTHY : ok >= HEALTHY, fail, ok };
}

/** 사용자 요청을 UP 서버에 번갈아 나눈다. */
export function route(up: boolean[], total = USERS): number[] {
  const ups = up.flatMap((u, i) => (u ? [i] : []));
  const out = up.map(() => 0);
  for (let i = 0; i < total; i++) out[ups[i % ups.length]]++;
  return out;
}

/** 한 주기마다 체크 결과로 상태를 갱신하고, 그 직후 들어온 사용자 요청을 나눈다. */
export function simulate(): Cycle[] {
  let st: St[] = [0, 1, 2].map(() => ({ up: true, fail: 0, ok: 0 }));
  return PROBES.map((p, i) => {
    const prev = st;
    const pass = [true, p, true];
    st = st.map((s, k) => step(s, pass[k]));
    const note = st.map((s, k) =>
      s.up
        ? s.fail
          ? "UP · 실패 " + s.fail + "/" + UNHEALTHY
          : prev[k].up
            ? "UP · 정상"
            : "UP · 성공 " + s.ok + "/" + HEALTHY
        : s.ok
          ? "DOWN · 성공 " + s.ok + "/" + HEALTHY
          : "DOWN · 실패 " + UNHEALTHY + "/" + UNHEALTHY
    );
    const reqs = route(st.map(s => s.up));
    return {
      n: i + 1,
      pass,
      st,
      note,
      reqs,
      failed: reqs.reduce((a, n, k) => a + (pass[k] ? 0 : n), 0),
    };
  });
}

const YC = [78, 152, 226];
const LBX = 300;
const SX = 440;
const NEW: St = { up: true, fail: 0, ok: 0 };
const OUT = 2;
const BACK = 2;
const REQ = 3;

type Dot = { x: number; y: number; cls: string; r: number };
type Srv = {
  cls: string;
  note: string;
  hot: boolean;
  pips: { n: number; fill: number; cls: string };
  reply: string;
  bad: boolean;
  tag: string;
  tagCls: string;
  chips: number[];
};

/** 실패 누적은 act 점, 복귀 성공 누적은 파란 점으로 채워진다. */
function pipsOf(s: St, prev: St) {
  if (s.up) {
    if (s.fail) return { n: UNHEALTHY, fill: s.fail, cls: "act" };
    if (!prev.up) return { n: HEALTHY, fill: s.ok, cls: "bluebox" };
    return { n: UNHEALTHY, fill: 0, cls: "act" };
  }
  return s.ok
    ? { n: HEALTHY, fill: s.ok, cls: "bluebox" }
    : { n: UNHEALTHY, fill: UNHEALTHY, cls: "act" };
}

function frame(
  head: string,
  srv: Srv[],
  dots: Dot[],
  bottom: string,
  bottomHot: boolean
): string {
  let g = text(16, 18, head, "h", "start");
  g += text(
    664,
    18,
    "interval " +
      INTERVAL +
      "s · unhealthy " +
      UNHEALTHY +
      "회 · healthy " +
      HEALTHY +
      "회 (예시 값)",
    "sm mut",
    "end"
  );
  g +=
    rect(16, 126, 80, 48, "box", 8) +
    text(56, 146, "사용자", "b") +
    text(56, 163, "요청 ×" + USERS, "sm mut");
  g += arrow(96, 150, 199, 150, "wire blue");
  g += rect(200, 44, 100, 212, "box", 8) + text(250, 64, "LB", "b");
  srv.forEach((s, i) => {
    const c = YC[i];
    g += line(LBX, c - 10, SX, c - 10, "wire faint");
    g += line(LBX, c + 12, SX, c + 12, "wire faint");
    g += rect(SX, c - 28, 160, 56, s.cls, 8);
    g +=
      text(452, c - 4, "S" + (i + 1), "b", "start") +
      text(452, c + 14, s.note, "sm " + (s.hot ? "hot b" : "mut"), "start");
    for (let j = 0; j < s.pips.n; j++)
      g += circle(512 + j * 16, c - 8, 5, j < s.pips.fill ? s.pips.cls : "box");
    if (s.reply)
      g += text(
        608,
        c - 6,
        "← " + s.reply,
        "sm mono b " + (s.bad ? "hot" : "mut"),
        "start"
      );
    if (s.tag) g += text(370, c + 28, s.tag, "sm " + s.tagCls);
    s.chips.forEach(x => (g += circle(x, c - 8, 5, "bluebox")));
  });
  g += text(340, 288, bottom, "sm " + (bottomHot ? "hot b" : "mut"));
  for (const d of dots) g += circle(d.x, d.y, d.r, d.cls);
  return g;
}

const view = (
  s: St,
  prev: St,
  note: string,
  extra: Partial<Srv> = {}
): Srv => ({
  cls: s.up ? "box" : "off",
  note,
  hot: s.up ? s.fail > 0 || !prev.up : s.ok > 0,
  pips: pipsOf(s, prev),
  reply: "",
  bad: false,
  tag: "",
  tagCls: "mut",
  chips: [],
  ...extra,
});

/** 체크 한 주기: 프로브가 나가고(OUT) 돌아오며(BACK) 상태가 바뀐 뒤, 사용자 요청이 새 상태대로 흩어진다(REQ). */
function round(cyc: Cycle[], i: number): string[] {
  const c = cyc[i];
  const prevSt = i ? cyc[i - 1].st : [NEW, NEW, NEW];
  const prevNote = i
    ? cyc[i - 1].note
    : ["UP · 정상", "UP · 정상", "UP · 정상"];
  const head = "체크 #" + c.n + " · t = " + c.n * INTERVAL + "초";
  const old = prevSt.map((s, k) => view(s, s, prevNote[k]));
  const out: string[] = [];
  const probe = (x: (k: number) => number, k: number): Dot => ({
    x: x(k),
    y: YC[k] - 10,
    cls: c.pass[k] ? "box" : "act",
    r: 4,
  });
  const nowv = (reply: boolean) =>
    c.st.map((s, k) =>
      view(s, prevSt[k], c.note[k], {
        reply: reply ? (c.pass[k] ? "200" : BAD[i]) : "",
        bad: !c.pass[k],
      })
    );
  const along = (from: number, to: number, n: number, k: number) =>
    moveAlong(
      [
        [from, YC[k] - 10],
        [to, YC[k] - 10],
      ],
      n,
      (x, y) => ({ x, y, cls: c.pass[k] ? "box" : "act", r: 4 })
    );
  const outD = [0, 1, 2].map(k => along(LBX, SX, OUT, k));
  const backD = [0, 1, 2].map(k => along(SX, LBX, BACK, k));
  for (let f = 0; f < OUT; f++)
    out.push(
      frame(
        head,
        old.map(s => ({ ...s, tag: "GET /healthz", tagCls: "mono mut" })),
        [0, 1, 2].map(k => ({ ...outD[k][f], cls: "box" })),
        "",
        false
      )
    );
  for (let f = 0; f < BACK; f++) {
    const last = f === BACK - 1;
    const srv = last ? nowv(true) : old;
    const dots = [0, 1, 2]
      .filter(k => c.pass[k] || i !== 2)
      .map(k => (last ? { ...probe(() => LBX, k) } : backD[k][f]));
    out.push(frame(head, srv, last ? [] : dots, "", false));
  }
  const bottom = "실패한 사용자 요청 " + c.failed + "/" + USERS;
  const paths = c.reqs.map((n, k) =>
    n
      ? moveAlong(
          [
            [96, 150],
            [200, 150],
            [LBX, YC[k] + 12],
            [SX, YC[k] + 12],
          ],
          REQ,
          (x, y) => ({ x, y, cls: c.pass[k] ? "bluebox" : "act", r: 5 })
        )
      : []
  );
  for (let f = 0; f < REQ; f++) {
    const last = f === REQ - 1;
    const srv = nowv(true).map((s, k) => ({
      ...s,
      tag: last
        ? c.reqs[k] === 0
          ? "트래픽 제외"
          : (c.pass[k] ? "요청 ×" : "실패 ×") + c.reqs[k]
        : "",
      tagCls: c.reqs[k] === 0 ? "mut" : c.pass[k] ? "blue" : "hot b",
    }));
    out.push(
      frame(
        head,
        srv,
        paths.flatMap(p => (p.length ? [p[f]] : [])),
        last ? bottom : "",
        last && c.failed > 0
      )
    );
  }
  return out;
}

/** 배포: 새 요청은 S1·S2 로만 가고, S3 의 진행 중 요청 둘이 끝나면 S3 가 풀에서 빠진다. */
function drain(): string[] {
  const head = "배포 · connection draining";
  const up = (): Srv => view(NEW, NEW, "UP · 정상");
  const s3 = (chips: number[], off: boolean): Srv =>
    off
      ? view({ up: false, fail: 0, ok: 0 }, NEW, "제외됨 · 배포 가능", {
          pips: { n: 0, fill: 0, cls: "act" },
        })
      : {
          ...view(NEW, NEW, "DRAINING · 진행 " + chips.length + "건", {
            chips,
            pips: { n: 0, fill: 0, cls: "act" },
          }),
          cls: "cmp",
          hot: true,
        };
  const out: string[] = [];
  const paths = [0, 1].map(k =>
    moveAlong(
      [
        [96, 150],
        [200, 150],
        [LBX, YC[k] + 12],
        [SX, YC[k] + 12],
      ],
      REQ + 1,
      (x, y) => ({ x, y, cls: "bluebox", r: 5 })
    )
  );
  const inflight = [540, 560];
  paths[0].forEach((_, f) => {
    const last = f === REQ;
    out.push(
      frame(
        head,
        [
          { ...up(), tag: last ? "요청 ×3" : "", tagCls: "blue" },
          { ...up(), tag: last ? "요청 ×3" : "", tagCls: "blue" },
          { ...s3(inflight, false), tag: "새 요청 차단", tagCls: "mut" },
        ],
        [paths[0][f], paths[1][f]],
        "",
        false
      )
    );
  });
  const leave = (x: number) =>
    moveAlong(
      [
        [x, YC[2] - 8],
        [SX + 160, YC[2] - 8],
      ],
      2,
      (px, py) => ({ x: px, y: py, cls: "bluebox", r: 5 })
    );
  const a = leave(inflight[1]);
  const keep = (s: Srv) => ({ ...s, tag: "요청 ×3", tagCls: "blue" });
  a.forEach(d =>
    out.push(
      frame(
        head,
        [keep(up()), keep(up()), s3([inflight[0]], false)],
        [d],
        "",
        false
      )
    )
  );
  const b = leave(inflight[0]);
  b.forEach(d =>
    out.push(
      frame(head, [keep(up()), keep(up()), s3([], false)], [d], "", false)
    )
  );
  out.push(
    frame(
      head,
      [keep(up()), keep(up()), s3([], true)],
      [],
      "실패한 사용자 요청 0/" + USERS,
      false
    )
  );
  return out;
}

export const viz: NetViz = {
  title: "헬스 체크가 서버를 빼고 다시 넣는 과정",
  label:
    "헬스 체크 실패가 쌓여 서버가 DOWN 되고, 성공이 쌓여 UP 으로 돌아오는 과정과 connection draining",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const cyc = simulate();
    const mk = (idx: number[], caption: string): Scene => {
      const steps = idx.flatMap(i => round(cyc, i));
      return { svg: steps[steps.length - 1], steps, stepMs: 100, caption };
    };
    const dr = drain();
    return [
      mk(
        [0],
        "LB 가 5초마다 서버마다 GET /healthz 를 보내고, 모두 200 이 돌아와 세 서버 모두 UP 입니다."
      ),
      mk(
        [1, 2],
        "S2 가 503 을 돌려주거나 시간 초과가 나도 실패 2/3 까지는 UP 이라 S2 로 간 요청 2개씩이 실패합니다."
      ),
      mk(
        [3],
        "세 번째 실패로 S2 가 DOWN 이 되고, 이후 요청은 S1 과 S3 로만 갑니다."
      ),
      mk(
        [4, 5],
        "S2 의 성공이 2/2 까지 쌓이면 UP 으로 복귀하고 요청도 다시 받습니다."
      ),
      {
        svg: dr[dr.length - 1],
        steps: dr,
        stepMs: 100,
        caption:
          "배포할 때는 새 요청만 S1 과 S2 로 보내고, S3 의 진행 중 요청이 끝나면 S3 를 뺍니다.",
      },
    ];
  },
};
