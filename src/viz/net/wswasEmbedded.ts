import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function nest(
  x: number,
  outer: string,
  inner: string,
  outerCls: string,
  label: string,
  sub: string
): string {
  return (
    rect(x, 56, 270, 130, outerCls, 8) +
    text(x + 135, 80, outer, "b") +
    rect(x + 40, 100, 190, 66, "box", 6) +
    text(x + 135, 128, inner, "b") +
    text(x + 135, 148, sub, "sm mut") +
    text(x + 135, 206, label, "sm mut")
  );
}

function pair(hotL: boolean, note: string): string {
  return (
    nest(
      30,
      "Tomcat",
      "앱 (WAR)",
      hotL ? "cmp" : "box",
      "서버가 앱을 품음",
      "외부 Tomcat 에 배포"
    ) +
    nest(
      380,
      "JAR 하나",
      "내장 Tomcat + 앱",
      hotL ? "box" : "cmp",
      "앱이 서버를 품음",
      "main 에서 서버를 띄움"
    ) +
    text(340, 244, note, "b")
  );
}

function proxyChain(
  scheme: string,
  seen: string,
  ok: boolean,
  note: string
): string {
  return (
    rect(20, 90, 110, 56, "box", 6) +
    text(75, 123, "클라이언트", "b") +
    rect(220, 90, 110, 56, "cmp", 6) +
    text(275, 123, "Nginx", "b") +
    rect(450, 90, 190, 56, ok ? "cmp" : "off", 6) +
    text(545, 114, "Spring Boot", "b") +
    text(545, 134, "앱이 보는 스킴: " + seen, "sm mono") +
    arrow(132, 118, 218, 118, "wire hot") +
    arrow(332, 118, 448, 118, "wire hot") +
    text(175, 84, "HTTPS", "sm hot") +
    text(390, 84, "X-Forwarded-Proto: " + scheme, "sm mono mut") +
    text(340, 244, note, ok ? "b" : "b hot")
  );
}

export const viz: NetViz = {
  title: "서버가 앱을 품는 구조에서 앱이 서버를 품는 구조로",
  label:
    "외부 Tomcat 에 WAR 를 올리던 방식에서 Spring Boot 가 내장 서버를 품은 JAR 를 java -jar 로 실행하는 방식으로 바뀌고 Nginx 뒤에서 forward-headers-strategy 를 켜는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: pair(true, "WAR 를 외부 Tomcat 에 올리던 방식"),
        caption: "서버 버전과 설정을 앱과 따로 관리해야 했습니다.",
      },
      {
        svg: pair(
          false,
          "JAR 하나를 java -jar 로 실행하면 서버와 앱이 같이 올라옴"
        ),
        caption:
          "Spring Boot 는 Tomcat 을 의존성으로 품고 main 에서 띄웁니다. 포트는 server.port 로, 기본값은 8080 입니다.",
      },
      {
        svg: pair(
          false,
          "서블릿 스택의 기본 서버는 Tomcat, Jetty 로 교체 가능"
        ),
        caption:
          "spring-boot-starter-tomcat 을 제외하고 spring-boot-starter-jetty 를 넣으면 Jetty 로 바뀝니다.",
      },
      {
        svg: proxyChain(
          "https",
          "http",
          false,
          "기본값 NONE(클라우드 플랫폼 외): HTTPS 를 HTTP 로 오해"
        ),
        caption:
          "기본값은 지원되는 클라우드 플랫폼이 아니면 NONE 이라서, 켜지 않으면 HTTPS 로 들어온 요청을 앱이 HTTP 로 오해해 리다이렉트가 어긋날 수 있습니다.",
      },
      {
        svg: proxyChain(
          "https",
          "https",
          true,
          "server.forward-headers-strategy=NATIVE 로 프록시 헤더를 해석"
        ),
        caption:
          "X-Forwarded-For 와 X-Forwarded-Proto 를 앱이 해석하게 합니다. 압축은 Nginx 와 앱 중 한 곳에서만 걸면 되니 앞단에서 처리한다면 앱 쪽은 끄는 편이 낫습니다.",
      },
      {
        svg: pair(false, "서버 설정이 앱 코드 쪽 책임이 됨"),
        caption:
          "컨테이너 이미지에는 JAR 하나가 들어가고 서버 버전도 앱 의존성과 함께 올라갑니다. 외부 Tomcat 의 버전과 설정을 따로 관리하던 부담이 줄었습니다.",
      },
    ];
  },
};
