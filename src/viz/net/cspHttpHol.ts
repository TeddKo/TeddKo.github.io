import { rect, text, type NetViz, type Scene } from "./svg.ts";

type St = "ok" | "wait" | "stop";
const CLS: Record<St, string> = { ok: "cmp", wait: "box", stop: "off" };

function draw(head: string, rows: [string, St][], note: string): string {
  let g = text(16, 24, head, "h", "start");
  rows.forEach(([label, st], i) => {
    const y = 50 + i * 52;
    g += text(40, y + 28, "요청 " + "ABC"[i], "b", "start");
    g += rect(120, y, 520, 40, CLS[st], 6);
    g += text(380, y + 25, label, "b");
  });
  return g + text(340, 236, note, "b hot");
}

export const viz: NetViz = {
  title: "HTTP/1.1, HTTP/2, HTTP/3 은 지연이 번지는 범위가 다르다",
  label:
    "HTTP/1.1 은 응답이 순서대로, HTTP/2 는 스트림 다중화지만 TCP 패킷 유실에 모두 멈추고, HTTP/3 은 유실된 스트림만 늦어지는 과정",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          "HTTP/1.1: 한 연결",
          [
            ["응답 대기 (느림)", "wait"],
            ["A 뒤에서 줄을 섬", "stop"],
            ["A 뒤에서 줄을 섬", "stop"],
          ],
          "응답은 요청이 나간 순서대로 옵니다"
        ),
        caption:
          "연결은 기본적으로 유지되지만, HTTP/1.1 은 한 연결에서 응답이 요청 순서대로 와야 해서 앞 응답이 느리면 뒤가 줄을 섭니다. 브라우저는 서버마다 연결을 여러 개 열어 우회해 왔습니다.",
      },
      {
        svg: draw(
          "HTTP/2: 한 연결, 스트림 3개",
          [
            ["스트림 1 진행", "ok"],
            ["스트림 3 진행", "ok"],
            ["스트림 5 진행", "ok"],
          ],
          "여러 요청이 한 연결에서 동시에 오갑니다"
        ),
        caption:
          "바이너리 프레임과 스트림 덕분에 한 연결 안에서 요청이 동시에 오갑니다. 헤더는 양쪽이 상태를 공유하는 HPACK(RFC 7541) 테이블로 줄입니다. 같은 서버로 가는 요청은 Authorization, User-Agent 같은 헤더가 거의 같아서 모바일 회선에서는 작지 않은 이득입니다.",
      },
      {
        svg: draw(
          "HTTP/2: TCP 패킷 하나 유실",
          [
            ["유실, 재전송 대기", "stop"],
            ["같이 멈춤", "stop"],
            ["같이 멈춤", "stop"],
          ],
          "스트림은 여럿이어도 아래 TCP 는 바이트 스트림 하나"
        ),
        caption:
          "HTTP/2 스펙에도 TCP 레벨 head-of-line blocking 은 해결하지 않는다고 적혀 있습니다. 와이파이에서 LTE 로 넘어가거나 신호가 약해 손실이 잦으면 체감됩니다.",
      },
      {
        svg: draw(
          "HTTP/3: QUIC 스트림 3개",
          [
            ["유실, 이 스트림만 늦어짐", "stop"],
            ["진행", "ok"],
            ["진행", "ok"],
          ],
          "신뢰성이 스트림 단위라 다른 스트림은 막히지 않습니다"
        ),
        caption:
          "요청-응답 쌍마다 QUIC 스트림이 따로 있어, 패킷 하나가 유실돼도 그 스트림만 늦어집니다. RFC 9114 는 막히거나 손실이 난 스트림 하나가 다른 스트림의 진행을 막지 않는다고 합니다.",
      },
    ];
  },
};
