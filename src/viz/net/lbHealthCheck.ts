import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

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

type Srv = {
  cls: string;
  note: string;
  hot: boolean;
  probe: string | null;
  bad: boolean;
  n: number;
  mode: "ok" | "fail" | "drain" | "none";
};
const YC = [78, 152, 226];

function frame(
  head: string,
  cfgHot: boolean,
  srv: Srv[],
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
    cfgHot ? "sm hot b" : "sm mut",
    "end"
  );
  g +=
    rect(16, 126, 80, 48, "box", 8) +
    text(56, 148, "사용자", "b") +
    text(56, 164, "요청 ×" + USERS, "sm mut");
  g += arrow(96, 150, 200, 150, "wire blue");
  g +=
    rect(200, 44, 100, 212, "box", 8) +
    text(250, 146, "LB", "b") +
    text(250, 163, "로드 밸런서", "sm mut");
  srv.forEach((s, i) => {
    const c = YC[i];
    g += rect(440, c - 28, 160, 56, s.cls, 8);
    g +=
      text(452, c - 4, "S" + (i + 1), "b", "start") +
      text(452, c + 14, s.note, "sm " + (s.hot ? "hot b" : "mut"), "start");
    if (s.probe !== null) {
      g +=
        arrow(300, c - 10, 440, c - 10, "wire hot") +
        text(370, c - 16, "GET /healthz", "sm mono mut");
      g += text(
        608,
        c - 6,
        "← " + s.probe,
        "sm mono b " + (s.bad ? "hot" : "mut"),
        "start"
      );
    }
    if (s.mode === "none") {
      g += text(370, c + 20, "트래픽 제외", "sm mut");
    } else if (s.mode === "drain") {
      g += text(370, c + 20, "진행 중 ×" + s.n, "sm blue");
    } else {
      g += arrow(
        300,
        c + 12,
        440,
        c + 12,
        s.mode === "ok" ? "wire blue" : "wire blue dash"
      );
      g += text(
        370,
        c + 28,
        s.mode === "fail" ? "요청 ×" + s.n + " 실패" : "요청 ×" + s.n,
        "sm " + (s.mode === "fail" ? "hot b" : "blue")
      );
    }
  });
  g += text(340, 288, bottom, "sm " + (bottomHot ? "hot b" : "mut"));
  return g;
}

export const viz: NetViz = {
  title: "헬스 체크가 서버를 빼고 다시 넣는 과정",
  label:
    "헬스 체크 실패가 쌓여 서버가 DOWN 되고, 성공이 쌓여 UP 으로 돌아오는 과정과 connection draining",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const cyc = simulate();
    const caps = [
      "LB 가 5초마다 서버마다 GET /healthz 를 보냅니다. 모두 200 이라 세 서버 모두 UP 입니다.",
      "S2 가 503 을 돌려줍니다. 실패 1/3 이라 아직 UP 이고, 요청 2개가 S2 로 가서 실패합니다.",
      "이번에는 응답이 없습니다(timeout). 실패 2/3 에서도 UP 이라 요청 2개가 또 실패합니다.",
      "세 번째 실패로 S2 가 DOWN 이 됩니다. 이후 요청은 S1 과 S3 로만 갑니다.",
      "S2 가 살아났지만 성공 1/2 입니다. 아직 DOWN 이라 트래픽은 돌아오지 않습니다.",
      "성공 2/2 가 되어 S2 가 UP 으로 복귀하고 트래픽도 다시 받습니다.",
    ];
    const scenes: Scene[] = cyc.map((c, i) => ({
      svg: frame(
        "체크 #" + c.n + " · t = " + c.n * INTERVAL + "초",
        false,
        c.st.map((s, k) => ({
          cls: s.up ? "box" : "off",
          note: c.note[k],
          hot: s.up ? s.fail > 0 || c.note[k].includes("성공") : s.ok > 0,
          probe: c.pass[k] ? "200" : BAD[i],
          bad: !c.pass[k],
          n: c.reqs[k],
          mode: c.reqs[k] === 0 ? "none" : c.pass[k] ? "ok" : "fail",
        })),
        "실패한 사용자 요청 " + c.failed + "/" + USERS,
        c.failed > 0
      ),
      caption: caps[i],
    }));
    const up = (note = "UP · 정상"): Srv => ({
      cls: "box",
      note,
      hot: false,
      probe: null,
      bad: false,
      n: 3,
      mode: "ok",
    });
    scenes.push({
      svg: frame(
        "임계값 정하기",
        true,
        [0, 1, 2].map(() => ({ ...up(), n: 2 })),
        "작은 값: 빠른 제외와 복귀 · 큰 값: 순간 흔들림에 둔감",
        false
      ),
      caption:
        "임계값이 작을수록 빨리 빼고 빨리 넣지만 순간 흔들림에도 빠집니다.",
    });
    scenes.push({
      svg: frame(
        "배포 · connection draining",
        false,
        [
          up(),
          up(),
          {
            cls: "cmp",
            note: "DRAINING · 진행 2건",
            hot: true,
            probe: null,
            bad: false,
            n: 2,
            mode: "drain",
          },
        ],
        "새 요청은 S1·S2 로만 보내고 S3 의 기존 요청은 끝까지 처리합니다",
        false
      ),
      caption:
        "배포할 때는 connection draining 을 씁니다. 새 요청은 막고 진행 중 요청은 마저 처리합니다.",
    });
    scenes.push({
      svg: frame(
        "배포 · connection draining",
        false,
        [
          up(),
          up(),
          {
            cls: "off",
            note: "제외됨 · 배포 가능",
            hot: false,
            probe: null,
            bad: false,
            n: 0,
            mode: "none",
          },
        ],
        "실패한 사용자 요청 0/" + USERS,
        false
      ),
      caption:
        "진행 중이던 요청이 끝나면 S3 를 뺍니다. 사용자는 실패를 겪지 않습니다.",
    });
    return scenes;
  },
};
