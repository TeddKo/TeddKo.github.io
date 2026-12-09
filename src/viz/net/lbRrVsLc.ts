import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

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
const PH = 250;
const PY = 28;
const PX = [10, 345];
const ROW0 = 46;
const ROW_H = 62;

function panel(
  px: number,
  label: string,
  sub: string,
  t: Tick | null,
  nextServer: number | null,
  peaks: number[],
  hotPeak: boolean
): string {
  let g = rect(px, PY, PW, PH, "panel", 8);
  g += text(px + PW / 2, PY + 20, label, "h");
  g += text(px + PW / 2, PY + 37, sub, "sm mut");
  for (let s = 0; s < SERVERS; s++) {
    const top = PY + ROW0 + s * ROW_H;
    const mid = top + 27;
    const chosen = t !== null && t.server === s;
    g += rect(px + 8, top, PW - 16, 54, chosen ? "cmp" : "panel", 6);
    g += rect(px + 16, mid - 15, 34, 30, "box", 6);
    g += text(px + 33, mid + 4, "S" + (s + 1), "b");
    if (nextServer === s) g += arrow(px + 5, mid, px + 15, mid, "wire");
    const list = t ? t.servers[s] : [];
    let cx = px + 68;
    for (const r of list) {
      const w = r.long ? 52 : 36;
      const isNew = t !== null && r.id === t.req.id;
      g += rect(
        cx,
        mid - 12,
        w,
        24,
        isNew ? "act" : r.long ? "bluebox" : "box",
        5
      );
      g += text(
        cx + w / 2,
        mid + 4,
        "R" + r.id,
        isNew || r.long ? "b inv" : "b"
      );
      cx += w + 4;
    }
    if (chosen) g += arrow(px + 52, mid, px + 64, mid, "wire hot");
    g += text(px + PW - 14, mid - 2, "활성 " + list.length, "b", "end");
    const hot = hotPeak && peaks[s] > 1 && peaks[s] === Math.max(...peaks);
    g += text(
      px + PW - 14,
      mid + 13,
      "피크 " + peaks[s],
      hot ? "sm hot b" : "sm mut",
      "end"
    );
  }
  return g;
}

function legend(y: number): string {
  return (
    rect(176, y - 10, 28, 14, "bluebox", 4) +
    text(210, y + 1, "긴 요청 (" + LONG_TICKS + "틱)", "sm mut", "start") +
    rect(312, y - 10, 18, 14, "box", 4) +
    text(336, y + 1, "짧은 요청 (1틱)", "sm mut", "start") +
    rect(462, y - 10, 18, 14, "act", 4) +
    text(486, y + 1, "방금 배정", "sm mut", "start")
  );
}

const fmt = (a: number[]) =>
  a.map((n, i) => "S" + (i + 1) + " " + n).join(", ");

export const viz: NetViz = {
  title: "같은 요청을 라운드 로빈과 최소 연결로 나누면",
  label:
    "서버 세 대에 요청 아홉 개를 라운드 로빈과 최소 연결 방식으로 배정하는 과정",
  W: 680,
  H: 310,
  scenes(): Scene[] {
    const rr = simulate("rr");
    const lc = simulate("lc");
    const none = [0, 0, 0];
    const frame = (
      head: string,
      a: Tick | null,
      b: Tick | null,
      na: number | null,
      nb: number | null,
      pa: number[],
      pb: number[],
      hot: boolean,
      foot = legend(PY + PH + 20)
    ) =>
      text(340, 16, head, "b") +
      panel(
        PX[0],
        "Round Robin",
        na === null ? "차례대로 돌아가며 배정" : "다음 차례: S" + (na + 1),
        a,
        na,
        pa,
        hot
      ) +
      panel(
        PX[1],
        "Least Connections",
        nb === null
          ? "활성 연결이 가장 적은 서버에 배정"
          : "활성 최소: S" + (nb + 1),
        b,
        nb,
        pb,
        hot
      ) +
      foot;
    const scenes: Scene[] = [
      {
        svg: frame(
          "서버 3대 · 요청 R1~R9 가 한 틱에 하나씩 도착",
          null,
          null,
          0,
          0,
          none,
          none,
          false
        ),
        caption:
          "동일 사양 서버 3대에 요청 9개가 한 틱에 하나씩 옵니다. R1, R4, R7 은 긴 요청입니다.",
      },
    ];
    for (let i = 0; i < REQUESTS; i++) {
      const a = rr[i];
      const b = lc[i];
      const r = a.req;
      const head =
        "틱 " + a.tick + " · R" + r.id + " 도착" + (r.long ? " (긴 요청)" : "");
      const caption = r.long
        ? "R" +
          r.id +
          " 는 긴 요청입니다. RR 은 S" +
          (a.server + 1) +
          " 에 활성 " +
          a.servers[a.server].length +
          "개, LC 는 S" +
          (b.server + 1) +
          " 에 활성 " +
          b.servers[b.server].length +
          "개로 둡니다."
        : "R" +
          r.id +
          " 도착. RR 은 S" +
          (a.server + 1) +
          " 에, LC 는 S" +
          (b.server + 1) +
          " 에 배정합니다.";
      scenes.push({
        svg: frame(head, a, b, a.next, b.next, a.peaks, b.peaks, false),
        caption,
      });
    }
    const settled = (t: Tick): Tick => ({
      ...t,
      server: -1,
      req: { ...t.req, id: -1 },
    });
    const ra = settled(rr[REQUESTS - 1]);
    const la = settled(lc[REQUESTS - 1]);
    scenes.push({
      svg: frame(
        "피크 활성 수 (서버별 최대)",
        ra,
        la,
        null,
        null,
        ra.peaks,
        la.peaks,
        true
      ),
      caption:
        "피크 활성 수는 RR 이 " +
        fmt(ra.peaks) +
        ", LC 는 " +
        fmt(la.peaks) +
        " 입니다. RR 은 S1 에 몰립니다.",
    });
    scenes.push({
      svg: frame(
        "정리",
        ra,
        la,
        null,
        null,
        ra.peaks,
        la.peaks,
        true,
        text(
          340,
          PY + PH + 20,
          "서버 사양이 다르면 서버마다 가중치(weight)를 줍니다",
          "sm mut"
        )
      ),
      caption:
        "가중치(Weighted)를 붙이면 서버 사양 차이도 반영해 요청을 나눌 수 있습니다.",
    });
    return scenes;
  },
};
