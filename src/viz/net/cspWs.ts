import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

const CX = 110;
const SX = 570;

function base(note: string): string {
  return (
    rect(CX - 60, 12, 120, 30, "box", 6) +
    text(CX, 32, "클라이언트", "b") +
    rect(SX - 60, 12, 120, 30, "box", 6) +
    text(SX, 32, "서버", "b") +
    line(CX, 44, CX, 220, "wire faint") +
    line(SX, 44, SX, 220, "wire faint") +
    text(340, 252, note, "b hot")
  );
}
const toS = (y: number, label: string, cls = "wire hot") =>
  arrow(CX + 6, y, SX - 6, y, cls) + text(340, y - 6, label, "sm mono");
const toC = (y: number, label: string, cls = "wire blue") =>
  arrow(SX - 6, y, CX + 6, y, cls) + text(340, y - 6, label, "sm mono");

export const viz: NetViz = {
  title: "WebSocket 은 HTTP Upgrade 로 시작해 양방향 채널로 바뀐다",
  label:
    "GET Upgrade 와 101 응답, 프레임과 ping/pong, HTTP/2 확장 CONNECT, 끊김과, 재연결은 직접 설계해야 한다는 점",
  W: 680,
  H: 272,
  scenes(): Scene[] {
    return [
      {
        svg:
          base("시작은 평범한 HTTP Upgrade 요청") +
          toS(100, "GET /chat  Upgrade: websocket"),
        caption:
          "WebSocket(RFC 6455, 2011년 12월)은 HTTP 요청으로 시작합니다. 클라이언트가 Sec-WebSocket-Key 를 실어 Upgrade 를 요청합니다.",
      },
      {
        svg:
          base("101 Switching Protocols") +
          toS(80, "GET /chat  Upgrade: websocket", "wire") +
          toC(140, "101  Sec-WebSocket-Accept"),
        caption:
          "서버는 키에 고정된 GUID 를 붙여 SHA-1 로 해시하고 base64 한 값을 Sec-WebSocket-Accept 로 돌려줘 핸드셰이크를 읽었음을 증명합니다.",
      },
      {
        svg:
          base("TCP 연결 위의 양방향 메시지 채널") +
          toS(90, "프레임 (클라이언트는 마스킹)") +
          toC(130, "프레임") +
          toS(170, "ping", "wire dash") +
          toC(200, "pong", "wire dash"),
        caption:
          "이후에는 프레임으로 통신하고, ping/pong 컨트롤 프레임으로 연결이 살아 있는지 확인합니다. 클라이언트 프레임 마스킹은 라이브러리가 처리합니다.",
      },
      {
        svg:
          base("HTTP/2: 확장 CONNECT (RFC 8441, 2018년 9월)") +
          toC(80, "SETTINGS_ENABLE_CONNECT_PROTOCOL = 1", "wire blue") +
          toS(130, "CONNECT  :protocol = websocket") +
          toC(180, "2xx (스트림 하나 = WebSocket 연결)"),
        caption:
          "HTTP/2 에는 Upgrade 헤더와 101 응답이 없어 같은 방식이 안 됩니다. 확장 CONNECT 로 WebSocket 이 다른 HTTP/2 요청과 연결 하나를 같이 씁니다.",
      },
      {
        svg:
          base("재연결은 라이브러리가 해 주지 않습니다") +
          toS(100, "ping", "wire dash") +
          rect(CX + 90, 130, 340, 40, "off", 6) +
          text(340, 155, "NAT 나 통신사 장비가 연결을 끊음", "b"),
        caption:
          "모바일에서는 NAT 나 통신사 장비가 오래 조용한 연결을 끊는 일이 흔해 주기적인 ping 이 사실상 필수입니다. onFailure 의 재연결(백오프, 마지막 메시지부터 이어받기)은 직접 설계합니다. WebSocket 을 쓰는 비용의 대부분이 여기에 있습니다.",
      },
    ];
  },
};
