import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type N = { cls: string; tag?: string };
const idle: N = { cls: "box" };

function draw(
  leader: N,
  f1: N,
  f2: N,
  arrows: string,
  note: string,
  prod: N = idle
): string {
  const node = (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    n: N
  ) =>
    rect(x, y, w, h, n.cls, 6) +
    text(
      x + w / 2,
      y + h / 2 + 4,
      label,
      "b" + (n.cls === "cmp" ? " hot" : "")
    ) +
    (n.tag ? text(x + w / 2, y + h + 16, n.tag, "sm mut") : "");
  return (
    node(30, 100, 110, 50, "프로듀서", prod) +
    node(290, 100, 110, 50, "leader", leader) +
    node(520, 50, 110, 44, "follower 1", f1) +
    node(520, 160, 110, 44, "follower 2", f2) +
    arrows +
    text(340, 262, note, "b hot")
  );
}

const send = arrow(142, 118, 288, 118, "wire hot");
const back = arrow(288, 134, 142, 134, "wire blue");
const repl = (cls = "wire blue") =>
  arrow(518, 76, 402, 112, cls) + arrow(518, 180, 402, 138, cls);

export const viz: NetViz = {
  title: "acks 는 누가 받아야 성공으로 칠지를 정합니다",
  label:
    "프로듀서의 acks 0, 1, all 에서 성공 응답 시점과 leader 장애 시 유실 여부, 멱등성의 중복 제거, 배치 전송 조건을 보여 주는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const ok = (tag?: string): N => ({ cls: "cmp", tag });
    return [
      {
        svg: draw(
          idle,
          idle,
          idle,
          send,
          "acks=0: 기다리지 않고 보내고 잊습니다"
        ),
        caption:
          'acks 는 "누가 받아야 성공으로 칠 것인가"입니다. acks=0 은 응답을 기다리지 않습니다.',
      },
      {
        svg: draw(
          ok(),
          idle,
          idle,
          send + back,
          "acks=1: leader 가 자기 로그에 쓰면 성공",
          { cls: "box", tag: "성공 응답" }
        ),
        caption:
          "acks=1 은 leader 가 자기 로그에 쓰면 성공 응답을 보냅니다. follower 로의 복제는 그 뒤입니다.",
      },
      {
        svg: draw(
          { cls: "off", tag: "복제 직전 장애" },
          { cls: "box", tag: "레코드 없음" },
          { cls: "box", tag: "레코드 없음" },
          send,
          "acks=1 은 복제 직전 leader 가 죽으면 레코드가 사라집니다",
          { cls: "box", tag: "성공으로 알고 있음" }
        ),
        caption:
          "leader 가 복제 직전에 죽으면 follower 에는 레코드가 없습니다. 프로듀서는 성공으로 알고 있는데 데이터는 유실됩니다.",
      },
      {
        svg: draw(
          ok(),
          ok(),
          ok(),
          send + repl() + back,
          "acks=all: ISR 의 복제본이 모두 받아야 성공 (현재 기본값)",
          { cls: "box", tag: "성공 응답" }
        ),
        caption:
          "acks=all 은 ISR 의 복제본이 모두 받아야 성공입니다. 현재 클라이언트의 기본값이 이쪽입니다.",
      },
      {
        svg: draw(
          ok("seq 5 한 번만 기록"),
          idle,
          idle,
          arrow(142, 112, 288, 112, "wire hot") +
            arrow(142, 140, 288, 140, "wire hot dash") +
            text(214, 100, "전송", "sm hot") +
            text(214, 158, "재시도 (같은 seq)", "sm hot"),
          "enable.idempotence=true(기본): 프로듀서 ID + 시퀀스 번호로 중복 제거",
          { cls: "box", tag: "PID + seq 5" }
        ),
        caption:
          "재시도가 일어나도 브로커가 시퀀스 번호로 중복을 걸러내 같은 레코드가 두 번 쌓이지 않습니다. acks=all, retries > 0, max.in.flight.requests.per.connection ≤ 5 가 필요하고, 충돌하는 값을 명시하면 ConfigException 이 납니다.",
      },
      {
        svg: draw(
          idle,
          idle,
          idle,
          arrow(142, 125, 288, 125, "wire hot") +
            text(214, 112, "한 번에 전송", "sm hot"),
          "batch.size(기본 16 KB)가 차거나 linger.ms(기본 5 ms)가 지나면 전송",
          { cls: "cmp", tag: "파티션별로 레코드를 모음" }
        ),
        caption:
          "처리량은 배치가 좌우합니다. linger 를 키우면 요청 수가 줄고 처리량이 늘지만 지연이 그만큼 붙습니다.",
      },
    ];
  },
};
