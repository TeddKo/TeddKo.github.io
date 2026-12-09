import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function path(
  lbTag: string,
  srvTag: string,
  leg1: [string, string],
  leg2: [string, string],
  note: string
): string {
  return (
    rect(16, 96, 90, 44, "box", 6) +
    text(61, 123, "클라이언트", "b") +
    rect(250, 96, 140, 44, "cmp", 6) +
    text(320, 116, "로드 밸런서", "b hot") +
    text(320, 133, lbTag, "sm") +
    rect(540, 96, 120, 44, "box", 6) +
    text(600, 116, "서버", "b") +
    text(600, 133, srvTag, "sm") +
    arrow(108, 118, 248, 118, leg1[1]) +
    text(178, 104, leg1[0], "sm b") +
    arrow(392, 118, 538, 118, leg2[1]) +
    text(465, 104, leg2[0], "sm b") +
    text(340, 232, note, "b hot")
  );
}

type Lb = { cls: string; tag: string };

function ha(a: Lb, b: Lb, to: 0 | 1, note: string): string {
  let g =
    rect(16, 96, 90, 44, "box", 6) +
    text(61, 123, "클라이언트", "b") +
    rect(150, 20, 260, 200, "soft", 8) +
    text(280, 40, "가상 IP 하나를 공유 (keepalived, VRRP)", "sm mut") +
    rect(190, 56, 180, 54, a.cls, 6) +
    text(280, 78, "로드 밸런서 A", "b") +
    text(280, 98, a.tag, "sm") +
    rect(190, 136, 180, 54, b.cls, 6) +
    text(280, 158, "로드 밸런서 B", "b") +
    text(280, 178, b.tag, "sm") +
    rect(520, 96, 130, 44, "box", 6) +
    text(585, 123, "서버 풀", "b");
  g += arrow(108, 118, to === 0 ? 188 : 188, to === 0 ? 83 : 163, "wire hot");
  g += arrow(372, to === 0 ? 83 : 163, 518, 118, "wire hot");
  return g + text(340, 252, note, "b hot");
}

function region(): string {
  return (
    rect(16, 96, 90, 44, "box", 6) +
    text(61, 123, "클라이언트", "b") +
    rect(170, 96, 130, 44, "cmp", 6) +
    text(235, 116, "DNS (GSLB)", "b hot") +
    text(235, 133, "지역별 다른 주소", "sm") +
    rect(440, 40, 130, 44, "box", 6) +
    text(505, 67, "지역 A", "b") +
    rect(440, 152, 130, 44, "box", 6) +
    text(505, 179, "지역 B", "b") +
    arrow(108, 118, 168, 118, "wire") +
    arrow(302, 112, 438, 68, "wire hot") +
    arrow(302, 124, 438, 174, "wire faint dash") +
    text(340, 232, "또는 같은 IP 를 여러 지역에서 광고하는 Anycast", "b hot")
  );
}

export const viz: NetViz = {
  title: "TLS 종료 위치와 로드 밸런서 이중화",
  label:
    "L7 에서 TLS 를 종료하는 경우, 재암호화, L4 통과, 가상 IP 를 넘겨받는 active-passive 이중화, DNS GSLB 와 Anycast 로 지역을 나누는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    const on: Lb = { cls: "cmp", tag: "활성: 트래픽 처리" };
    return [
      {
        svg: path(
          "TLS 종료 · 인증서 한곳",
          "평문 수신",
          ["HTTPS", "wire hot"],
          ["HTTP (사설망)", "wire blue"],
          "TLS 는 로드 밸런서가 끝내는 편이 일반적입니다"
        ),
        caption:
          "인증서를 한곳에서 관리하고 서버는 평문이나 사설망 안의 가벼운 암호화로 받습니다. L7 라우팅을 하려면 어차피 내용을 읽어야 합니다.",
      },
      {
        svg: path(
          "TLS 종료 후 다시 암호화",
          "TLS 수신",
          ["HTTPS", "wire hot"],
          ["HTTPS", "wire hot"],
          "로드 밸런서에서 서버까지도 암호화해야 한다면"
        ),
        caption:
          "이때는 로드 밸런서가 TLS 를 끝낸 뒤 서버로 다시 암호화(재암호화)해서 보냅니다.",
      },
      {
        svg: path(
          "TCP 로 통과",
          "TLS 종료",
          ["HTTPS", "wire hot"],
          ["HTTPS", "wire hot"],
          "TLS 를 종료하지 않는 L4 는 암호화된 채로 통과시킵니다"
        ),
        caption:
          "이 경우 서버가 TLS 를 끝냅니다. AWS NLB 의 TLS 리스너처럼 L4 에서 TLS 를 종료하는 제품도 있습니다.",
      },
      {
        svg: ha(
          on,
          { cls: "box", tag: "대기: 응답을 지켜봄" },
          0,
          "active-passive: 한 대가 활성, 다른 한 대는 대기"
        ),
        caption:
          "로드 밸런서 자체가 죽으면 모든 게 멈추니 이중화합니다. 둘 다 트래픽을 받는 active-active 는 용량이 늘지만 앞단에서 어떻게 나눌지를 따로 정해야 합니다.",
      },
      {
        svg: ha(
          { cls: "off", tag: "응답 없음" },
          { cls: "cmp", tag: "가상 IP 를 넘겨받아 활성" },
          1,
          "활성이 응답하지 않으면 대기 쪽이 가상 IP 를 넘겨받습니다"
        ),
        caption:
          "클라이언트가 보는 주소는 가상 IP 하나라 그대로입니다. 클라우드의 관리형 로드 밸런서(ALB 등)는 이 이중화를 서비스가 맡아 줍니다.",
      },
      {
        svg: region(),
        caption:
          "지역을 넘는 분산은 DNS 기반 GSLB 가 지역별로 다른 주소를 돌려주거나, 같은 IP 를 여러 지역에서 광고해 가장 가까운 곳으로 가게 하는 Anycast 로 합니다.",
      },
    ];
  },
};
