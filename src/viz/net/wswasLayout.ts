import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type Node = {
  x: number;
  y: number;
  w: number;
  label: string;
  sub?: string;
  cls?: string;
};

function node(n: Node): string {
  return (
    rect(n.x, n.y, n.w, 56, n.cls ?? "box", 6) +
    text(n.x + n.w / 2, n.y + (n.sub ? 24 : 33), n.label, "b") +
    (n.sub ? text(n.x + n.w / 2, n.y + 42, n.sub, "sm mut") : "")
  );
}

const link = (x1: number, x2: number, y: number, cls = "wire") =>
  arrow(x1, y, x2, y, cls);

function classic(hot: number, panels: boolean, note: string): string {
  const c = (i: number) => (i === hot ? "cmp" : "box");
  let g = text(16, 24, "전통적인 WEB-WAS-DB", "h", "start");
  if (panels) {
    g += rect(150, 70, 126, 120, "soft", 8) + text(213, 86, "DMZ", "sm mut");
    g += rect(304, 70, 126, 120, "soft", 8) + text(367, 86, "내부망", "sm mut");
    g += rect(450, 70, 130, 120, "soft", 8) + text(515, 86, "DB 망", "sm mut");
  }
  g += node({ x: 20, y: 102, w: 100, label: "브라우저", cls: c(0) });
  g += node({
    x: 160,
    y: 102,
    w: 110,
    label: "웹 서버",
    sub: "Apache httpd",
    cls: c(1),
  });
  g += node({
    x: 310,
    y: 102,
    w: 110,
    label: "WAS",
    sub: "Tomcat, JEUS",
    cls: c(2),
  });
  g += node({ x: 460, y: 102, w: 110, label: "DB", cls: c(3) });
  g += link(122, 158, 130) + link(272, 308, 130) + link(422, 458, 130);
  if (hot === 2) g += text(290, 122, "AJP", "sm mut");
  return g + text(340, 244, note, "b");
}

function modern(hot: number, note: string): string {
  const c = (i: number) => (i === hot ? "cmp" : "box");
  let g = text(16, 24, "클라우드 네이티브", "h", "start");
  g += node({ x: 20, y: 102, w: 90, label: "브라우저", sub: "앱", cls: c(0) });
  g += node({
    x: 150,
    y: 40,
    w: 100,
    label: "CDN",
    sub: "정적 자산",
    cls: c(1),
  });
  g += node({ x: 150, y: 140, w: 100, label: "LB / 게이트웨이", cls: c(2) });
  [0, 1, 2].forEach(
    i =>
      (g += node({
        x: 310,
        y: 80 + i * 52,
        w: 110,
        label: "앱 서버 " + (i + 1) + (i ? "" : " (컨테이너)"),
        cls: c(3),
      }).replace('height="56"', 'height="44"'))
  );
  g += node({ x: 480, y: 102, w: 90, label: "DB", cls: c(4) });
  g += arrow(112, 120, 148, 70, "wire") + arrow(112, 130, 148, 165, "wire");
  g +=
    arrow(252, 168, 308, 108, "wire") +
    arrow(252, 168, 308, 160, "wire") +
    arrow(252, 168, 308, 212, "wire");
  g += arrow(422, 130, 478, 130, "wire");
  return g + text(340, 252, note, "b");
}

export const viz: NetViz = {
  title: "전통적인 3티어와 클라우드 네이티브 구성",
  label:
    "브라우저에서 웹 서버, WAS, DB 로 이어지는 전통적인 구성과 CDN, 로드 밸런서, 여러 대의 앱 서버로 이어지는 클라우드 네이티브 구성을 장면별로 비교하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: classic(1, false, "맨 앞에 웹 서버, 그 뒤에 WAS, 맨 뒤에 DB"),
        caption:
          "국내 금융권이나 공공 시스템에서 흔한 구성은 앞에 Apache httpd, 뒤에 Tomcat 이나 JEUS 같은 WAS, 맨 뒤에 DB 입니다.",
      },
      {
        svg: classic(
          1,
          true,
          "보안 정책상 DMZ, 내부망, DB 망으로 나누는 경우가 많음"
        ),
        caption:
          "웹 서버는 DMZ 에, WAS 는 내부망에 두는 식으로 층이 갈렸습니다.",
      },
      {
        svg: classic(2, true, "정적은 웹 서버가 직접, 동적 요청만 WAS 로"),
        caption:
          "정적 파일은 웹 서버가 직접 응답하고 동적 요청만 WAS 로 넘기는 게 원래 의도였습니다. 둘을 잇는 방법은 mod_jk 나 mod_proxy_ajp 로 쓰는 AJP(Apache JServ Protocol)였습니다.",
      },
      {
        svg: modern(2, "CDN 은 정적 자산, LB 나 게이트웨이는 TLS 와 정책"),
        caption:
          "정적 자산은 CDN 에 올립니다. 로드 밸런서나 API 게이트웨이가 TLS 를 끝내고 인증과 rate limit 을 처리합니다.",
      },
      {
        svg: modern(3, "앱 서버는 컨테이너로 여러 대, HTTP 서버를 내장"),
        caption:
          "그 뒤에 컨테이너로 띄운 앱 서버가 여러 대 있습니다. Spring Boot, Node, Go 는 자기 안에 HTTP 서버가 있어 별도 웹 서버 없이 요청을 받을 수 있습니다.",
      },
    ];
  },
};
