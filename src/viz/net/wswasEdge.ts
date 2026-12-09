import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  sub = "",
  hot = false
): string {
  return (
    rect(x, y, w, h, hot ? "cmp" : "box", 6) +
    text(x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 5), label, "b") +
    (sub ? text(x + w / 2, y + h / 2 + 15, sub, "sm mut") : "")
  );
}

const SERVERS = [60, 110, 160];

function chain(
  mid: string,
  midSub: string,
  backs: number,
  note: string,
  extra = ""
): string {
  let g = box(20, 100, 100, 56, "클라이언트");
  g += box(220, 100, 130, 56, mid, midSub, true);
  g += arrow(122, 128, 218, 128, "wire hot");
  const ys = backs === 1 ? [128] : SERVERS.map(y => y + 4);
  ys.forEach((y, i) => {
    g +=
      rect(470, y - 18, 110, 36, "box", 6) +
      text(525, y + 5, "뒤쪽 서버 " + (i + 1), "sm");
    g += arrow(352, 128, 468, y, "wire");
  });
  return g + extra + text(340, 244, note, "b");
}

function gw(hot: string, note: string): string {
  const items = ["인증", "rate limit", "라우팅", "로깅"];
  let g = box(20, 100, 100, 56, "API 소비자");
  g += rect(200, 50, 170, 150, "cmp", 8) + text(285, 72, "API 게이트웨이", "b");
  items.forEach((s, i) => {
    g +=
      rect(216, 84 + i * 28, 138, 22, hot === s ? "act" : "box", 4) +
      text(285, 100 + i * 28, s, hot === s ? "sm inv" : "sm");
  });
  g +=
    arrow(122, 128, 198, 128, "wire hot") + arrow(372, 128, 468, 128, "wire");
  g += box(470, 100, 110, 56, "API 서버들");
  return g + text(340, 244, note, "b");
}

export const viz: NetViz = {
  title:
    "리버스 프록시, 로드 밸런서, CDN, API 게이트웨이는 제품이 아니라 위치와 역할",
  label:
    "리버스 프록시가 클라이언트 대신 뒤쪽 서버로 요청을 전달하고 로드 밸런서가 여러 대에 나누며 CDN 이 정적 자산을 캐시하고 API 게이트웨이가 공통 정책을 거는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: chain(
          "리버스 프록시",
          "Nginx",
          1,
          "클라이언트는 프록시만 보고 뒤쪽 서버는 보지 못함"
        ),
        caption:
          "Nginx 는 웹 서버이면서 리버스 프록시로 가장 많이 쓰이는 제품입니다. 클라이언트는 프록시 주소만 압니다.",
      },
      {
        svg: chain(
          "로드 밸런서",
          "업스트림 여러 개",
          3,
          "같은 일을 여러 대에 나눠 보냄"
        ),
        caption:
          "리버스 프록시가 업스트림을 여러 개 두면 사실상 로드 밸런서가 됩니다. 클라우드에서는 ALB 같은 관리형 서비스가 이 일을 합니다.",
      },
      {
        svg: chain(
          "CDN",
          "정적 자산 캐시",
          1,
          "사용자와 가까운 곳에서 정적 자산 응답"
        ),
        caption:
          "CDN 은 정적 자산을 사용자와 가까운 곳에 캐시해 두는 서비스라서, 웹 서버가 하던 정적 서빙의 상당 부분을 가져갑니다.",
      },
      {
        svg: gw("", "API 호출 단위로 공통 정책을 거는 관문"),
        caption:
          "Kong 이나 AWS API Gateway 가 API 게이트웨이에 해당합니다. 소비자의 API 호출 하나하나에 공통 정책이 걸립니다.",
      },
      {
        svg: gw(
          "라우팅",
          "프록시는 요청 전달, 게이트웨이는 소비자와 정책 관리"
        ),
        caption:
          "리버스 프록시와 겹치는 부분이 많지만, 프록시가 HTTP 요청을 전달하는 데 초점이 있다면 게이트웨이는 API 의 소비자와 정책을 관리하는 데 초점이 있습니다.",
      },
    ];
  },
};
