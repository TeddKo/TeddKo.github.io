import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const SERVERS = 3;
export const LONG_TICKS = 7;
export const LONG_IDS = [1, 4, 7];
export const REQUESTS = 9;

export type Policy = "rr" | "lc";
export type Req = { id: number; long: boolean; end: number };
export type Tick = {
  tick: number;
  req: Req;
  server: number;
  servers: Req[][];
  peaks: number[];
  next: number;
};

/** 틱마다 끝난 요청을 먼저 빼고, 도착한 요청 하나를 정책대로 배정한다. */
export function simulate(policy: Policy): Tick[] {
  const servers: Req[][] = Array.from({ length: SERVERS }, () => []);
  const peaks = Array(SERVERS).fill(0);
  const out: Tick[] = [];
  for (let tick = 1; tick <= REQUESTS; tick++) {
    for (let s = 0; s < SERVERS; s++)
      servers[s] = servers[s].filter(r => r.end > tick);
    const long = LONG_IDS.includes(tick);
    const req: Req = { id: tick, long, end: tick + (long ? LONG_TICKS : 1) };
    const server =
      policy === "rr" ? (tick - 1) % SERVERS : leastConnections(servers);
    servers[server].push(req);
    for (let s = 0; s < SERVERS; s++)
      peaks[s] = Math.max(peaks[s], servers[s].length);
    out.push({
      tick,
      req,
      server,
      servers: servers.map(a => [...a]),
      peaks: [...peaks],
      next: policy === "rr" ? tick % SERVERS : leastConnections(servers),
    });
  }
  return out;
}

/** 활성 연결이 가장 적은 서버, 동점이면 번호가 작은 쪽. */
function leastConnections(servers: Req[][]): number {
  let best = 0;
  for (let s = 1; s < servers.length; s++)
    if (servers[s].length < servers[best].length) best = s;
  return best;
}

const PW = 325;
const PH = 230;
const PY = 28;
const PX = [10, 345];
const MAX = 3;
const CAP = 2;
const D = 1;
const M = 3;
const F = 1;
const GROUP = 3;

type St = {
  lens: number[];
  dot: { x: number; y: number; long: boolean } | null;
  hl: number;
  peaks: number[] | null;
};

const mid = (s: number) => PY + 52 + s * 62;
const CY = mid(1);

function panel(px: number, label: string, st: St): string {
  let g =
    rect(px, PY, PW, PH, "panel", 8) + text(px + PW / 2, PY + 22, label, "h");
  if (st.dot)
    g += st.dot.long
      ? circle(st.dot.x, st.dot.y, 7, "act")
      : circle(st.dot.x, st.dot.y, 5, "box");
  g +=
    rect(px + 10, CY - 15, 44, 30, "box", 6) +
    text(px + 32, CY + 4, "요청", "b");
  g +=
    rect(px + 86, CY - 15, 40, 30, "box", 6) +
    text(px + 106, CY + 4, "LB", "b");
  g += arrow(px + 54, CY, px + 85, CY, "wire");
  for (let s = 0; s < SERVERS; s++) {
    const m = mid(s);
    const n = Math.min(MAX, st.lens[s]);
    g += line(px + 126, CY, px + 160, m, "wire faint");
    g += rect(px + 162, m - 24, PW - 170, 48, st.hl === s ? "cmp" : "panel", 6);
    g +=
      rect(px + 170, m - 15, 30, 30, "box", 6) +
      text(px + 185, m + 4, "S" + (s + 1), "b");
    g += rect(px + 208, m - 7, 90, 14, "panel", 3);
    if (n > 0.02)
      g += rect(
        px + 208,
        m - 7,
        n * 30,
        14,
        st.lens[s] > CAP ? "act" : "bluebox",
        3
      );
    g += line(px + 268, m - 10, px + 268, m + 10, "wire dash");
    g += text(px + 312, m + 4, Math.round(st.lens[s]), "b", "end");
    if (st.peaks)
      g += text(
        px + 298,
        m + 21,
        "피크 " + st.peaks[s],
        st.peaks[s] > CAP ? "sm hot b" : "sm mut",
        "end"
      );
  }
  g += text(px + 268, mid(0) - 29, "한계 " + CAP, "sm mut");
  return g;
}

function legend(y: number): string {
  return (
    circle(210, y - 3, 7, "act") +
    text(224, y + 1, "긴 요청", "sm mut", "start") +
    circle(318, y - 3, 5, "box") +
    text(329, y + 1, "짧은 요청", "sm mut", "start") +
    rect(430, y - 10, 24, 14, "bluebox", 3) +
    text(460, y + 1, "활성 연결", "sm mut", "start")
  );
}

const draw = (head: string, a: St, b: St, foot = legend(PY + PH + 22)) =>
  text(340, 16, head, "b") +
  panel(PX[0], "라운드 로빈", a) +
  panel(PX[1], "최소 연결", b) +
  foot;

const still = (lens: number[], peaks: number[] | null = null): St => ({
  lens,
  dot: null,
  hl: -1,
  peaks,
});

/** 이전 틱 상태에서 끝난 요청이 빠지고(D), 점이 서버로 날아가고(M), 막대가 찬다(F). */
function timeline(px: number, prev: Req[][], tick: number, t: Tick): St[] {
  const pre = prev.map(a => a.length);
  const post = prev.map(a => a.filter(r => r.end > tick).length);
  const after = t.servers.map(a => a.length);
  const mix = (x: number[], y: number[], f: number) =>
    x.map((v, i) => lerp(v, y[i], f));
  return [
    ...tween(D, f => still(mix(pre, post, f))),
    ...moveAlong(
      [
        [px + 32, CY],
        [px + 106, CY],
        [px + 150, mid(t.server)],
      ],
      M,
      (x, y) => ({
        lens: post,
        dot: { x, y, long: t.req.long },
        hl: -1,
        peaks: null,
      })
    ),
    ...tween(F, f => ({ ...still(mix(post, after, f)), hl: t.server })),
  ];
}

const fmt = (a: number[]) =>
  a.map((n, i) => "S" + (i + 1) + " " + n).join(", ");

export const viz: NetViz = {
  title: "같은 요청을 라운드 로빈과 최소 연결로 나누면",
  label:
    "서버 세 대에 요청 아홉 개를 라운드 로빈과 최소 연결 방식으로 배정하는 과정",
  W: 680,
  H: 304,
  scenes(): Scene[] {
    const rr = simulate("rr");
    const lc = simulate("lc");
    const zero = [0, 0, 0];
    const scenes: Scene[] = [
      {
        svg: draw("요청 R1~R9 · 서버 3대", still(zero), still(zero)),
        caption:
          "동일 사양 서버 3대에 요청 9개가 한 틱에 하나씩 오고, R1, R4, R7 은 긴 요청입니다.",
      },
    ];
    for (let g = 0; g < REQUESTS; g += GROUP) {
      const steps: string[] = [];
      for (let i = g; i < g + GROUP; i++) {
        const a = rr[i];
        const b = lc[i];
        const ta = timeline(
          PX[0],
          i ? rr[i - 1].servers : [[], [], []],
          a.tick,
          a
        );
        const tb = timeline(
          PX[1],
          i ? lc[i - 1].servers : [[], [], []],
          b.tick,
          b
        );
        const head =
          "R" + a.req.id + " 도착" + (a.req.long ? " (긴 요청)" : "");
        ta.forEach((st, k) => steps.push(draw(head, st, tb[k])));
      }
      const ids = rr.slice(g, g + GROUP);
      const to = (t: Tick[]) =>
        t
          .slice(g, g + GROUP)
          .map(x => "S" + (x.server + 1))
          .join("·");
      scenes.push({
        svg: steps[steps.length - 1],
        steps,
        stepMs: 90,
        caption:
          "R" +
          ids[0].req.id +
          "~R" +
          ids[GROUP - 1].req.id +
          " 도착, 긴 요청은 R" +
          ids.find(x => x.req.long)!.req.id +
          ". 배정은 RR " +
          to(rr) +
          ", LC " +
          to(lc) +
          ".",
      });
    }
    const ra = rr[REQUESTS - 1];
    const la = lc[REQUESTS - 1];
    const fin = (head: string, foot?: string) =>
      draw(
        head,
        still(
          ra.servers.map(x => x.length),
          ra.peaks
        ),
        still(
          la.servers.map(x => x.length),
          la.peaks
        ),
        foot
      );
    scenes.push({
      svg: fin("서버별 피크 활성 수"),
      caption:
        "피크 활성 수는 RR 이 " +
        fmt(ra.peaks) +
        ", LC 는 " +
        fmt(la.peaks) +
        " 이고 RR 은 S1 에 몰립니다.",
    });
    scenes.push({
      svg: fin(
        "정리",
        text(
          340,
          PY + PH + 22,
          "서버별 가중치 (weight) 로 사양 차이 반영",
          "sm mut"
        )
      ),
      caption:
        "가중치(Weighted)를 붙이면 서버 사양 차이도 반영해 요청을 나눌 수 있습니다.",
    });
    return scenes;
  },
};
