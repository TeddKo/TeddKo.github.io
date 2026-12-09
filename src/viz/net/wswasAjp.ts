import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function box(
  x: number,
  y: number,
  w: number,
  label: string,
  sub: string,
  cls = "box"
): string {
  return (
    rect(x, y, w, 56, cls, 6) +
    text(x + w / 2, y + 24, label, "b") +
    text(x + w / 2, y + 42, sub, "sm mut")
  );
}

function base(from: string, note: string, extra = "", wire = "wire"): string {
  let g = box(
    20,
    90,
    110,
    from === "attacker" ? "공격자" : "Apache httpd",
    from === "attacker" ? "AJP 포트에 접근" : "웹 서버",
    from === "attacker" ? "box" : "cmp"
  );
  g += box(260, 90, 120, "Tomcat", "AJP 커넥터 8009", "box");
  g += arrow(132, 118, 258, 118, wire);
  g +=
    rect(470, 60, 190, 116, "soft", 8) +
    text(565, 80, "웹 애플리케이션", "sm mut");
  return g + extra + text(340, 244, note, "b");
}

const files = (...n: string[]) =>
  n
    .map(
      (s, i) =>
        rect(486, 90 + i * 28, 158, 22, "box", 4) +
        text(565, 106 + i * 28, s, /[가-힣]/.test(s) ? "sm" : "sm mono")
    )
    .join("");

export const viz: NetViz = {
  title: "AJP 커넥터의 Ghostcat 과 바뀐 기본값",
  label:
    "Apache 와 Tomcat 을 잇는 AJP 커넥터에서 CVE-2020-1938 Ghostcat 이 파일 읽기와 JSP 실행으로 이어지는 과정과 Tomcat 9.0.31 이후 바뀐 address 와 secretRequired 기본값",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: base(
          "httpd",
          "mod_jk, mod_proxy_ajp: HTTP 대신 바이너리 프로토콜",
          "",
          "wire hot"
        ),
        caption:
          "Apache 와 Tomcat 을 mod_jk 나 mod_proxy_ajp 로 잇는 AJP 는 HTTP 대신 바이너리 프로토콜을 써서 오버헤드를 줄이려던 방식으로 오래 쓰였습니다. 이게 2020년에 문제가 됐습니다.",
      },
      {
        svg: base(
          "attacker",
          "CVE-2020-1938 Ghostcat: AJP 가 요청을 더 신뢰",
          files("WEB-INF", "META-INF", "임의 파일"),
          "wire hot"
        ),
        caption:
          "AJP 커넥터가 HTTP 커넥터보다 요청을 더 신뢰한다는 점을 노린 취약점입니다. AJP 포트에 접근할 수 있는 공격자는 웹 애플리케이션 안의 임의 파일, WEB-INF 와 META-INF 까지 읽을 수 있었습니다.",
      },
      {
        svg: base(
          "attacker",
          "읽기에서 끝나지 않고 파일을 JSP 로 실행",
          files("업로드된 파일 (JSP 로 실행)"),
          "wire hot"
        ),
        caption:
          "애플리케이션 안의 어떤 파일이든 JSP 로 실행시킬 수 있었습니다. 업로드된 파일이 웹 애플리케이션 경로에 저장되는 서비스라면 원격 코드 실행까지 이어질 수 있었습니다.",
      },
      {
        svg:
          rect(40, 50, 280, 150, "off", 8) +
          text(180, 76, "9.0.0.M1 ~ 9.0.30", "b") +
          text(180, 108, "영향을 받음", "sm mut") +
          rect(360, 50, 280, 150, "cmp", 8) +
          text(500, 76, "9.0.31 에서 수정", "b") +
          text(500, 108, "address 기본값: 루프백", "sm") +
          text(500, 136, "secretRequired 기본값: true", "sm") +
          text(500, 164, "secret 이 비면 커넥터가 시작되지 않음", "sm mut") +
          text(
            340,
            244,
            "예전 설정 그대로 Tomcat 만 올리면 AJP 연결이 안 됨",
            "b hot"
          ),
        caption:
          "address 를 지정하지 않으면 로컬에서만 연결을 받고, secret 에 값을 넣지 않으면 AJP 커넥터가 시작되지 않습니다. 위 기본값은 Tomcat 문서에 적힌 값입니다.",
      },
      {
        svg:
          rect(40, 50, 600, 120, "cmp", 8) +
          text(60, 78, '<Connector protocol="AJP/1.3"', "mono sm", "start") +
          text(60, 100, 'address="127.0.0.1" port="8009"', "mono sm", "start") +
          text(
            60,
            122,
            'secret="긴-무작위-공유-비밀값" secretRequired="true" />',
            "mono sm",
            "start"
          ) +
          text(
            60,
            152,
            'secretRequired="false" 는 신뢰할 수 있는 네트워크에서만',
            "sm mut",
            "start"
          ) +
          text(
            340,
            244,
            "AJP 를 쓸 이유가 없다면 HTTP 로 넘기는 편이 단순",
            "b"
          ),
        caption:
          "계속 써야 한다면 address, port, secret 을 명시합니다. 같은 장비나 내부망이라면 proxy_pass 한 줄로 충분합니다.",
      },
    ];
  },
};
