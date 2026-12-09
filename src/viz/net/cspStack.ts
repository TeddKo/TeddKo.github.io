import { rect, text, type NetViz, type Scene } from "./svg.ts";

type Box = { x: number; w: number; label: string };
type Layer = { y: number; boxes: Box[] };

const L: Layer[] = [
  { y: 212, boxes: [{ x: 40, w: 600, label: "IP 패킷" }] },
  {
    y: 164,
    boxes: [
      { x: 40, w: 340, label: "TCP" },
      { x: 400, w: 240, label: "UDP" },
    ],
  },
  {
    y: 116,
    boxes: [
      { x: 40, w: 340, label: "TLS 1.3" },
      { x: 400, w: 240, label: "QUIC (TLS 1.3 포함)" },
    ],
  },
  {
    y: 68,
    boxes: [
      { x: 40, w: 150, label: "HTTP/1.1" },
      { x: 200, w: 180, label: "HTTP/2" },
      { x: 400, w: 240, label: "HTTP/3" },
    ],
  },
  {
    y: 20,
    boxes: [
      {
        x: 40,
        w: 600,
        label: "API 스타일: REST, GraphQL, gRPC, WebSocket, SSE",
      },
    ],
  },
];

function draw(upto: number, note: string): string {
  let g = "";
  L.forEach((layer, i) => {
    if (i > upto) return;
    layer.boxes.forEach(b => {
      g += rect(b.x, layer.y, b.w, 36, i === upto ? "cmp" : "box", 6);
      g += text(b.x + b.w / 2, layer.y + 23, b.label, "b");
    });
  });
  return g + text(340, 272, note, "b hot");
}

export const viz: NetViz = {
  title: "IP 위에 전송, 보안, HTTP, API 스타일이 층으로 쌓인다",
  label:
    "아래에서 위로 IP, TCP 와 UDP, TLS 1.3 과 QUIC, HTTP/1.1 과 HTTP/2 와 HTTP/3, REST GraphQL gRPC WebSocket SSE 가 쌓이는 프로토콜 스택",
  W: 680,
  H: 292,
  scenes(): Scene[] {
    return [
      {
        svg: draw(0, "가장 아래: IP 패킷"),
        caption: "가장 아래에서 서버와 클라이언트는 IP 패킷을 주고받습니다.",
      },
      {
        svg: draw(1, "전송 계층의 갈림길: TCP 또는 UDP"),
        caption:
          "TCP 는 순서가 보장되는 바이트 스트림이고 유실된 패킷을 재전송합니다. UDP 는 데이터그램을 던질 뿐 아무것도 보장하지 않습니다.",
      },
      {
        svg: draw(2, "TLS 1.3 (RFC 8446, 2018년 8월)"),
        caption:
          "TLS 1.3 은 1-RTT 핸드셰이크로 암호화된 연결을 세웁니다. 이전에 접속한 서버에는 0-RTT 도 가능하지만 재전송 공격(replay) 보장이 없고, 이 얘기는 HTTP/3 쪽에서 다시 나옵니다.",
      },
      {
        svg: draw(3, "HTTP/3 은 TCP 가 아니라 UDP 위의 QUIC 에 얹힙니다"),
        caption:
          "UDP 위에서 신뢰성을 직접 만든 프로토콜이 QUIC 이고, TLS 1.3 이 QUIC 안에 들어 있습니다. HTTP/1.1 과 HTTP/2 는 TCP 위입니다.",
      },
      {
        svg: draw(4, "그 위에 API 스타일이 올라갑니다"),
        caption:
          "API 스타일은 HTTP 위에 올라갑니다. REST, GraphQL, SSE 는 HTTP 버전 어디서든, gRPC 는 HTTP/2, WebSocket 은 HTTP/1.1 Upgrade 또는 HTTP/2 위에서 동작합니다.",
      },
    ];
  },
};
