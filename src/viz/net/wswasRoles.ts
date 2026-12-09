import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function row(
  y: number,
  q: string,
  a: string,
  basis: string,
  hot: boolean
): string {
  return (
    rect(40, y, 330, 44, hot ? "cmp" : "box", 6) +
    text(56, y + 27, q, "b", "start") +
    arrow(372, y + 22, 418, y + 22, hot ? "wire hot" : "wire") +
    rect(420, y, 120, 44, hot ? "act" : "box", 6) +
    text(480, y + 27, a, hot ? "b inv" : "b") +
    text(556, y + 27, basis, "sm mut", "start")
  );
}

function three(hot: number, note: string): string {
  const q = [
    "정적 파일을 내주는가",
    "애플리케이션 코드를 실행하는가",
    "데이터를 돌려주는가",
  ];
  const a = ["웹 서버", "WAS", "API 서버"];
  const b = ["하는 일 기준", "하는 일 기준", "응답 기준"];
  let g = text(16, 24, "한 프로세스에 던지는 세 가지 질문", "h", "start");
  q.forEach((s, i) => (g += row(50 + i * 58, s, a[i], b[i], i === hot)));
  return g + text(340, 244, note, "b");
}

function pair(l: string[], r: string[], note: string, hot = true): string {
  let g = "";
  [l, r].forEach((c, i) => {
    const x = 40 + i * 330;
    g += rect(x, 50, 280, 150, i ? "cmp" : "box", 8);
    g += text(x + 140, 76, c[0], "b");
    c.slice(1).forEach(
      (s, j) =>
        (g += text(
          x + 140,
          108 + j * 28,
          s,
          j === c.length - 2 || /[가-힣]/.test(s) ? "sm mut" : "mono"
        ))
    );
  });
  return g + text(340, 244, note, hot ? "b hot" : "b");
}

export const viz: NetViz = {
  title: "웹 서버, WAS, API 서버는 같은 층위의 분류가 아니다",
  label:
    "웹 서버, WAS, API 서버가 정적 파일, 애플리케이션 코드 실행, 데이터 응답이라는 서로 다른 질문에 따로 답하고 한 프로세스가 셋을 겸하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: three(-1, "셋 중 하나를 고르는 질문이 아닙니다"),
        caption:
          "어떤 프로세스든 이 세 질문에 따로 답할 수 있습니다. 웹 서버와 WAS 는 소프트웨어가 하는 일, API 서버는 돌려주는 응답을 기준으로 한 이름입니다.",
      },
      {
        svg: three(
          0,
          "웹 서버: 이 경로는 디스크의 이 파일, 저 경로는 저쪽 서버로 전달"
        ),
        caption:
          "웹 서버는 HTML, CSS, JS, 이미지 같은 정적 파일을 내주고 TLS 종료, 압축, 리다이렉트, 접근 로그를 맡으며 동적 요청은 뒤쪽 서버로 넘깁니다. Nginx, Apache httpd, Caddy 가 대표적입니다.",
      },
      {
        svg: three(1, "WAS: 서블릿 컨테이너가 코드를 호출"),
        caption:
          "WAS 는 요청을 받아 서블릿이나 프레임워크 코드를 호출하고 스레드, 세션, 생명주기를 관리합니다. Tomcat 이 가장 널리 쓰입니다.",
      },
      {
        svg: pair(
          ["Tomcat", "서블릿, JSP", "서블릿 컨테이너"],
          [
            "WildFly, WebLogic, JEUS",
            "EJB, JMS, JTA 까지",
            "Jakarta EE 스펙의 더 넓은 범위",
          ],
          "Tomcat 은 풀 스택 서버가 아닌 서블릿 컨테이너"
        ),
        caption:
          "EJB, JMS, JTA 까지 제공하는 쪽은 WildFly, WebLogic, JEUS 같은 애플리케이션 서버가 맡았습니다. 해외에서는 application server 나 servlet container 라고 부릅니다.",
      },
      {
        svg: three(
          2,
          "GET /orders/1001 에 JSON 응답: 이 앱이 API 서버이자 WAS"
        ),
        caption:
          "HTML 대신 JSON 을 돌려주는 Spring Boot, Express 로 만든 Node 앱, Go 의 net/http 서버가 모두 API 서버입니다. Spring Boot 앱은 동시에 WAS 입니다.",
      },
      {
        svg: pair(
          ["Tomcat 9 이하, Spring Boot 2", "javax.*"],
          ["Tomcat 10 이상, Spring Boot 3", "jakarta.*"],
          "Jakarta EE 9 부터 javax.* 가 jakarta.* 로 바뀜"
        ),
        caption:
          "Java EE 는 Jakarta EE 가 되며 스펙과 TCK 가 Eclipse Foundation 으로 넘어갔습니다. 버전 조합이 안 맞으면 이름 차이 때문에 클래스를 못 찾는 오류가 납니다.",
      },
    ];
  },
};
