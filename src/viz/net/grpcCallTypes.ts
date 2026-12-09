import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

/** d: c 는 클라이언트 → 서버, s 는 서버 → 클라이언트. x0 는 출발, x1 은 도착 위치. */
export type Msg = {
  d: "c" | "s";
  x0: number;
  x1: number;
  step: number;
  trailer?: boolean;
};
export type Row = { name: string; sig: string; msgs: Msg[] };

const c = (x0: number, x1: number, step: number): Msg => ({
  d: "c",
  x0,
  x1,
  step,
});
const s = (x0: number, x1: number, step: number): Msg => ({
  d: "s",
  x0,
  x1,
  step,
});
const t = (x0: number, x1: number, step: number): Msg => ({
  d: "s",
  x0,
  x1,
  step,
  trailer: true,
});

export const ROWS: Row[] = [
  {
    name: "Unary",
    sig: "rpc GetUser(UserReq) returns (User)",
    msgs: [c(90, 150, 0), s(170, 230, 1), t(200, 260, 1)],
  },
  {
    name: "Server streaming",
    sig: "rpc ListOrders(OrderReq) returns (stream Order)",
    msgs: [
      c(90, 150, 0),
      s(170, 230, 1),
      s(210, 270, 2),
      s(250, 310, 2),
      t(280, 340, 2),
    ],
  },
  {
    name: "Client streaming",
    sig: "rpc Upload(stream Chunk) returns (UploadSummary)",
    msgs: [
      c(90, 150, 0),
      c(130, 190, 1),
      c(170, 230, 1),
      s(250, 310, 2),
      t(280, 340, 2),
    ],
  },
  {
    name: "Bidirectional streaming",
    sig: "rpc Chat(stream ChatMsg) returns (stream ChatMsg)",
    msgs: [
      c(90, 150, 0),
      c(150, 210, 1),
      s(160, 220, 1),
      c(200, 260, 2),
      s(220, 280, 2),
      s(270, 330, 2),
      t(300, 360, 2),
    ],
  },
];

/** 각 행의 마지막 메시지는 트레일러(grpc-status: 0) 여야 한다. */
export const trailerOk = (r: Row) => r.msgs[r.msgs.length - 1].trailer === true;
export const clientCount = (r: Row) => r.msgs.filter(m => m.d === "c").length;
export const serverCount = (r: Row) =>
  r.msgs.filter(m => m.d === "s" && !m.trailer).length;

const H = 336;
const RH = 76;

function row(i: number, r: Row, upTo: number, active: boolean): string {
  const y = 4 + i * RH;
  const lc = y + 34;
  const ls = y + 58;
  let g = rect(4, y, 672, 70, active ? "cmp" : "panel", 8);
  g +=
    text(14, y + 16, r.sig, "mono sm", "start") +
    text(666, y + 16, r.name, "b hot", "end");
  g +=
    text(14, lc + 4, "클라이언트", "sm mut", "start") +
    text(14, ls + 4, "서버", "sm mut", "start");
  g +=
    line(80, lc, 660, lc, "wire faint") + line(80, ls, 660, ls, "wire faint");
  for (const m of r.msgs) {
    if (m.step > upTo) continue;
    if (m.d === "c") g += arrow(m.x0, lc, m.x1, ls, "wire hot");
    else {
      g += arrow(
        m.x0,
        ls,
        m.x1,
        lc,
        m.trailer ? "wire blue dash" : "wire blue"
      );
      if (m.trailer)
        g += text(m.x1 + 6, y + 28, "grpc-status: 0", "mono sm blue", "start");
    }
  }
  return g;
}

const legend = () =>
  arrow(40, 322, 70, 322, "wire hot") +
  text(76, 326, "요청 메시지 (클라이언트 → 서버)", "sm mut", "start") +
  arrow(290, 322, 320, 322, "wire blue") +
  text(326, 326, "응답 메시지 (서버 → 클라이언트)", "sm mut", "start") +
  arrow(540, 322, 570, 322, "wire blue dash") +
  text(576, 326, "트레일러", "sm mut", "start");

/** active 행 번호와 그 행에서 보일 step 까지. 앞 행은 전부, 뒤 행은 비움. */
function frame(active: number, step: number, foot: string): string {
  return (
    ROWS.map((r, i) =>
      row(i, r, i < active ? 99 : i === active ? step : -1, i === active)
    ).join("") + foot
  );
}

export const viz: NetViz = {
  title: "gRPC 호출 네 가지",
  label:
    "gRPC 의 Unary, Server streaming, Client streaming, Bidirectional streaming 호출에서 메시지가 오가는 순서",
  W: 680,
  H,
  scenes(): Scene[] {
    const out: Scene[] = [
      {
        svg: frame(-1, -1, legend()),
        caption:
          "gRPC 호출은 네 가지입니다. 요청과 응답 메시지를 몇 개씩 주고받느냐가 다릅니다.",
      },
    ];
    const caps = [
      [
        "Unary 는 요청 하나를 보냅니다.",
        "서버가 응답 하나와 트레일러 grpc-status: 0 으로 끝냅니다. 일반 함수 호출과 같습니다.",
      ],
      [
        "Server streaming 은 요청 하나를 보냅니다.",
        "서버가 응답을 하나 보냅니다. 아직 호출은 끝나지 않았습니다.",
        "응답이 계속 흘러오다 서버가 트레일러를 보내면 끝납니다.",
      ],
      [
        "Client streaming 은 클라이언트가 청크를 보내기 시작합니다.",
        "청크를 계속 보냅니다. 서버는 다 받을 때까지 기다립니다.",
        "서버가 요약 응답 하나와 트레일러를 보내고 끝납니다.",
      ],
      [
        "Bidirectional 은 양쪽이 한 스트림에 동시에 보냅니다. 클라이언트가 먼저 보냅니다.",
        "서버 응답이 다음 요청과 엇갈립니다. 양방향의 순서는 서로 독립입니다.",
        "서버가 마지막 메시지와 트레일러로 스트림을 끝냅니다.",
      ],
    ];
    caps.forEach((cs, i) =>
      cs.forEach((cap, step) =>
        out.push({ svg: frame(i, step, legend()), caption: cap })
      )
    );
    out.push({
      svg: frame(
        99,
        99,
        text(
          340,
          326,
          "네 가지 모두 HTTP/2 연결 위 스트림 하나: 헤더 → 메시지들 → 트레일러",
          "sm b hot"
        )
      ),
      caption: "네 가지 모두 HTTP/2 연결의 스트림 하나 위에서 동작합니다.",
    });
    return out;
  },
};
