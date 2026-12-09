import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function draw(
  id: string,
  idCls: string,
  link: "wifi" | "cell" | "none",
  linkCls: string,
  note: string
): string {
  let g =
    rect(30, 60, 120, 70, "box", 6) +
    text(90, 100, "앱", "b") +
    rect(530, 60, 120, 70, "box", 6) +
    text(590, 100, "서버", "b") +
    rect(190, 20, 300, 30, "soft", 6) +
    text(340, 40, id, idCls);
  if (link === "wifi")
    g +=
      arrow(150, 85, 528, 85, linkCls) +
      text(340, 78, "와이파이 경로", "sm mut");
  if (link === "cell")
    g +=
      arrow(150, 105, 528, 105, linkCls) +
      text(340, 124, "셀룰러 경로", "sm mut");
  return g + text(340, 190, note, "b hot");
}

export const viz: NetViz = {
  title: "QUIC 은 연결 ID 로 이어 가고, 0-RTT 는 반복돼도 되는 요청에만 쓴다",
  label:
    "와이파이에서 셀룰러로 바뀔 때 TCP 는 끊기고 QUIC 은 연결 ID 로 이어지며, 0-RTT 에는 GET 처럼 반복돼도 되는 요청만 싣는 과정",
  W: 680,
  H: 216,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          "출발지 IP, 포트, 목적지 IP, 포트",
          "b",
          "wifi",
          "wire ink",
          "TCP: 4가지 값의 조합으로 연결을 식별"
        ),
        caption: "TCP 연결은 출발지 IP, 포트, 목적지 IP, 포트로 식별됩니다.",
      },
      {
        svg: draw(
          "출발지 IP 가 바뀜",
          "b hot",
          "cell",
          "wire dash",
          "경로가 바뀌면 TCP 연결이 끊깁니다"
        ),
        caption:
          "와이파이에서 셀룰러로 넘어가면 출발지가 바뀌어 연결이 끊깁니다. 엘리베이터에서 내리는 순간 업로드가 끊기던 경험이 이 경우입니다.",
      },
      {
        svg: draw(
          "연결 ID 로 식별",
          "b",
          "cell",
          "wire hot",
          "QUIC: 경로가 바뀌어도 같은 연결"
        ),
        caption:
          "QUIC 은 연결 ID 로 연결을 식별해 경로가 바뀌어도 이어 갑니다. RFC 9000 은 이 버전의 QUIC 에서는 클라이언트만 migrate 할 수 있다고 적었습니다.",
      },
      {
        svg: draw(
          "0-RTT: 첫 요청을 핸드셰이크와 함께",
          "b",
          "wifi",
          "wire blue",
          "GET 은 괜찮고, 주문 POST 는 두 번 처리될 수 있음"
        ),
        caption:
          "전송 파라미터와 암호 파라미터를 같이 협상해 TCP 핸드셰이크 뒤에 TLS 를 하던 것보다 왕복이 적고, 이전에 접속한 서버에는 첫 요청을 0-RTT 로 같이 보냅니다. 앞서 말한 재전송 공격(replay) 문제 때문에 GET 처럼 반복돼도 되는 요청에만 씁니다.",
      },
    ];
  },
};
