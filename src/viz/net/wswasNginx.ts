import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  sub = "",
  cls = "box"
): string {
  return (
    rect(x, y, w, h, cls, 6) +
    text(x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 5), label, "b") +
    (sub ? text(x + w / 2, y + h / 2 + 15, sub, "sm mono mut") : "")
  );
}

function flow(hot: "static" | "app" | "", note: string, extra = ""): string {
  let g = box(20, 100, 110, 56, "클라이언트", "api.example.com");
  g += box(200, 80, 130, 96, "Nginx", "443 ssl", "cmp");
  g += arrow(132, 128, 198, 128, "wire hot");
  g += box(
    450,
    40,
    190,
    44,
    "/var/www",
    "/static/ expires 7d",
    hot === "static" ? "cmp" : "box"
  );
  g += box(
    450,
    110,
    190,
    36,
    "10.0.1.11:8080",
    "",
    hot === "app" ? "cmp" : "box"
  );
  g += box(
    450,
    160,
    190,
    36,
    "10.0.1.12:8080",
    "",
    hot === "app" ? "cmp" : "box"
  );
  g += arrow(332, 105, 448, 66, hot === "static" ? "wire hot" : "wire");
  g +=
    arrow(332, 128, 448, 128, hot === "app" ? "wire hot" : "wire") +
    arrow(332, 150, 448, 178, hot === "app" ? "wire hot" : "wire");
  g += text(540, 100, "upstream app", "sm mut");
  return g + extra + text(340, 244, note, "b");
}

function host(seen: string, ok: boolean, note: string): string {
  return (
    box(20, 80, 120, 56, "클라이언트", "api.example.com") +
    box(250, 80, 120, 56, "Nginx", "", "cmp") +
    box(480, 80, 160, 56, "앱 서버", "", ok ? "cmp" : "off") +
    arrow(142, 108, 248, 108, "wire hot") +
    arrow(372, 108, 478, 108, "wire hot") +
    text(425, 70, "Host: " + seen, "mono sm hot") +
    text(
      340,
      190,
      ok
        ? "리다이렉트 URL 을 클라이언트 도메인으로 만듦"
        : "리다이렉트 URL 이 어긋남",
      ok ? "sm" : "sm hot"
    ) +
    text(340, 244, note, "b")
  );
}

export const viz: NetViz = {
  title: "Nginx 리버스 프록시가 요청을 나누고 헤더를 채우는 과정",
  label:
    "Nginx 가 TLS 를 끝내고 /static/ 은 직접 응답하고 나머지는 upstream 두 대로 넘기며 Host 와 X-Forwarded 헤더를 채우는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: flow("", "443 에서 TLS 를 끝내고 경로별로 나눔"),
        caption:
          "ssl_certificate 와 ssl_certificate_key 로 TLS 를 끝내고 location 규칙에 따라 요청을 나눕니다.",
      },
      {
        svg: flow("static", "/static/ 은 디스크에서 직접, 7일 캐시"),
        caption:
          "location /static/ 은 root /var/www 에서 직접 응답하고 expires 7d 를 붙입니다.",
      },
      {
        svg: flow("app", "그 외 / 는 proxy_pass http://app"),
        caption:
          "나머지 요청은 upstream app 에 적은 두 서버로 proxy_pass 하며 proxy_http_version 1.1 을 씁니다.",
      },
      {
        svg: host(
          "app",
          false,
          "기본값 Host $proxy_host: 업스트림 이름이 넘어감"
        ),
        caption:
          "Nginx 문서를 보면 proxy_set_header 의 기본값이 Host $proxy_host 이고 클라이언트가 보낸 Host 헤더는 업스트림으로 넘어가지 않습니다. 앱 서버는 app 이라는 업스트림 이름만 봅니다.",
      },
      {
        svg: host(
          "$host",
          true,
          "proxy_set_header Host $host; 로 접속한 도메인을 전달"
        ),
        caption:
          "X-Real-IP, X-Forwarded-For, X-Forwarded-Proto 도 같은 이유로 직접 채워 줘야 앱이 원래 클라이언트 IP 와 스킴을 알 수 있습니다.",
      },
    ];
  },
};
