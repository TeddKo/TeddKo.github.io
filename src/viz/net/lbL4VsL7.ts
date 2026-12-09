import {
  arrow,
  line,
  path,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const REQS = ["GET /api/orders", "GET /img/logo.png", "POST /api/pay"];
export const L4_NAMES = ["서버 A", "서버 B", "서버 C"];
export const L4_PICK = 1;
export const L7_NAMES = ["api-1", "api-2", "static-1"];
const L7_POOL = ["API 풀", "API 풀", "정적 풀"];
const API_POOL = ["api-1", "api-2"];

/** L4 는 연결 단위로 서버를 고르므로 그 연결 위 요청은 전부 같은 서버로 간다. */
export const routeL4 = (reqs: string[]): string[] =>
  reqs.map(() => L4_NAMES[L4_PICK]);

/** L7 은 요청마다 경로를 읽고, API 풀 안에서는 번갈아 보낸다. */
export function routeL7(reqs: string[]): string[] {
  let api = 0;
  return reqs.map(r =>
    r.split(" ")[1].startsWith("/api/")
      ? API_POOL[api++ % API_POOL.length]
      : "static-1"
  );
}

type Opt = {
  conn: boolean;
  lockA: boolean;
  lockB: "closed" | "open" | null;
  reqs: number;
  active: boolean;
  xff: boolean;
  sub: string;
};
const SY = [36, 80, 124];

const lock = (cx: number, cy: number, open: boolean) =>
  rect(cx - 6, cy, 12, 9, open ? "cmp" : "box", 2) +
  path(
    "M" + (cx - 3.5) + " " + cy + "v-3.5a3.5 3.5 0 0 1 7 0v" + (open ? 1 : 3.5),
    "wire"
  );

function half(l7: boolean, o: Opt): string {
  const oy = l7 ? 174 : 0;
  const c = oy + 96;
  const names = l7 ? L7_NAMES : L4_NAMES;
  const targets = l7 ? routeL7(REQS) : routeL4(REQS);
  const tgt =
    o.reqs > 0
      ? names.indexOf(targets[o.reqs - 1])
      : !l7 && o.conn
        ? L4_PICK
        : -1;
  const hot = o.active && o.conn;
  let g = rect(4, oy + 2, 672, 160, "panel", 8);
  g += text(
    16,
    oy + 22,
    l7 ? "L7 · 요청 단위" : "L4 · 연결 단위",
    "h",
    "start"
  );
  if (!l7 && o.conn)
    g += text(
      130,
      oy + 22,
      "198.51.100.7:51234 → 203.0.113.10:443 TCP",
      "sm mono mut",
      "start"
    );
  if (o.sub) g += text(664, oy + 22, o.sub, "sm mut", "end");
  g +=
    line(84, c, 260, c, "wire faint") +
    line(420, c, 480, c, "wire faint") +
    line(480, oy + SY[0] + 17, 480, oy + SY[2] + 17, "wire faint");
  for (let i = 0; i < 3; i++) {
    const top = oy + SY[i];
    g += line(480, top + 17, 540, top + 17, "wire faint");
    g += rect(540, top, 120, 34, hot && tgt === i ? "cmp" : "box", 6);
    if (l7) {
      g +=
        text(600, top + 15, names[i], "b") +
        text(600, top + 28, L7_POOL[i], "sm mut");
    } else {
      g += text(600, top + 22, names[i], "b");
    }
  }
  g +=
    rect(12, oy + 78, 72, 36, "box", 6) + text(48, oy + 100, "클라이언트", "b");
  g += rect(260, oy + 66, 160, 60, hot ? "cmp" : "box", 8);
  g += text(340, oy + 90, l7 ? "L7 로드 밸런서" : "L4 로드 밸런서", "b");
  g += l7
    ? text(340, oy + 108, "TLS 종료 · 경로로 분배", "sm mut")
    : text(340, oy + 108, "VIP 203.0.113.10:443", "sm mono mut");
  if (hot) {
    g += arrow(84, c, 260, c, "wire hot");
    if (tgt >= 0) {
      const ty = oy + SY[tgt] + 17;
      g += line(420, c, 480, c, "wire hot");
      if (ty !== c) g += line(480, c, 480, ty, "wire hot");
      g += arrow(480, ty, 540, ty, "wire hot");
    }
  }
  for (let i = 0; i < o.reqs; i++) {
    const y = oy + 114 + i * 14;
    const newest = hot && i === o.reqs - 1;
    g += text(92, y, REQS[i], "sm mono " + (newest ? "hot" : "mut"), "start");
    g += text(
      256,
      y,
      "→ " + targets[i],
      "sm " + (newest ? "hot b" : "mut"),
      "end"
    );
  }
  if (o.lockA)
    g +=
      lock(172, oy + 76, false) + text(184, oy + 85, "TLS", "sm mut", "start");
  if (o.lockB) g += lock(450, oy + 76, o.lockB === "open");
  if (o.xff)
    g += text(340, oy + 154, "+ X-Forwarded-For: 198.51.100.7", "sm mono hot");
  return g;
}

const off: Opt = {
  conn: false,
  lockA: false,
  lockB: null,
  reqs: 0,
  active: false,
  xff: false,
  sub: "",
};
const L4_SUM = "빠름 · 프로토콜 무관 · 내용은 못 읽음";
const L7_SUM = "경로·헤더·쿠키 라우팅 · TLS 종료 · 재시도 · 파싱 비용";

export const viz: NetViz = {
  title: "L4 는 연결을, L7 은 요청을 나눈다",
  label:
    "L4 로드 밸런서는 TCP 연결 단위로, L7 로드 밸런서는 HTTP 요청 단위로 서버를 고르는 과정",
  W: 680,
  H: 340,
  scenes(): Scene[] {
    const a4: Opt = { ...off, conn: true, active: true };
    const locked4: Opt = { ...a4, lockA: true, lockB: "closed" };
    const done4: Opt = { ...locked4, reqs: 3, active: false };
    const a7: Opt = {
      ...off,
      conn: true,
      active: true,
      lockA: true,
      lockB: "open",
    };
    const s = (a: Opt, b: Opt, caption: string): Scene => ({
      svg: half(false, a) + half(true, b),
      caption,
    });
    return [
      s(
        off,
        off,
        "L4 LB 는 TCP 연결 단위로 서버를 고릅니다. 클라이언트에겐 VIP 하나만 보입니다."
      ),
      s(
        a4,
        off,
        "연결이 맺어지면 LB 가 서버 B 를 고릅니다. 이 연결은 끝까지 B 로 갑니다."
      ),
      s(
        locked4,
        off,
        "TLS 는 LB 를 그대로 통과합니다. LB 는 암호문이라 요청 내용을 읽지 못합니다."
      ),
      s(
        { ...locked4, reqs: 1 },
        off,
        "첫 요청 GET /api/orders 는 연결이 B 에 붙어 있어서 B 로 갑니다."
      ),
      s(
        { ...locked4, reqs: 2 },
        off,
        "GET /img/logo.png 도 같은 연결 위에 있으니 B 로 갑니다."
      ),
      s(
        { ...locked4, reqs: 3 },
        off,
        "POST /api/pay 까지 세 요청이 모두 B 로 갑니다. 경로는 LB 가 보지 않습니다."
      ),
      s(
        done4,
        a7,
        "L7 LB 는 TLS 를 여기서 끝내고(종료) 평문 HTTP 요청을 읽습니다."
      ),
      s(
        done4,
        { ...a7, reqs: 1 },
        "GET /api/orders 는 /api/* 규칙에 따라 API 풀의 api-1 로 갑니다."
      ),
      s(
        done4,
        { ...a7, reqs: 2 },
        "GET /img/logo.png 는 /img/* 규칙에 따라 정적 풀의 static-1 로 갑니다."
      ),
      s(
        done4,
        { ...a7, reqs: 3 },
        "POST /api/pay 는 다시 API 풀로 가고 api-2 가 받습니다. 풀 안에서는 번갈아 보냅니다."
      ),
      s(
        done4,
        { ...a7, reqs: 3, xff: true },
        "LB 가 원래 클라이언트 IP 를 X-Forwarded-For 헤더에 붙여 서버로 넘깁니다."
      ),
      s(
        { ...done4, sub: L4_SUM },
        { ...a7, reqs: 3, xff: true, sub: L7_SUM },
        "L4 는 빠르고 프로토콜을 가리지 않습니다. L7 은 경로·헤더·쿠키로 나누고 재시도도 하지만 파싱 비용이 듭니다."
      ),
    ];
  },
};
