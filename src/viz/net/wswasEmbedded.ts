import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, chip, node, scene, seg } from "./wswasKit.ts";

const MY = 125;

function deploy(t: number): string {
  const done = t > 0.55;
  let g = rect(200, 55, 280, 140, "box", 8) + text(340, 78, "Tomcat", "b");
  if (done) g += node(260, 100, 160, 50, "앱", "cmp", "WAR");
  else
    g += chip(
      at(
        [
          [70, MY],
          [340, MY],
        ],
        seg(t, 0, 0.5)
      ),
      60,
      "WAR",
      "bluebox",
      "sm mono"
    );
  return g + text(340, 222, "서버 버전 · 설정 따로 관리", "sm mut");
}

function jar(t: number): string {
  const up = t > 0.45;
  let g =
    t < 0.4
      ? chip(
          at(
            [
              [60, MY],
              [260, MY],
            ],
            seg(t, 0, 0.35)
          ),
          84,
          "java -jar",
          "bluebox",
          "sm mono"
        )
      : "";
  g += rect(200, 55, 300, 140, "cmp", 8) + text(350, 78, "JAR 하나", "b");
  g +=
    node(220, 100, 130, 60, "내장 Tomcat", up ? "cmp" : "off") +
    node(370, 100, 110, 60, "앱", "box");
  if (t > 0.7)
    g +=
      arrow(528, MY, 502, MY, "wire hot") +
      chip([600, MY], 120, "server.port 8080", "box", "sm mono");
  return g;
}

function jetty(t: number): string {
  const swapped = t > 0.7;
  let g = chip(
    [140, 18],
    200,
    "spring-boot-starter-tomcat",
    t > 0.15 ? "off" : "box",
    "sm mono"
  );
  if (!swapped)
    g += chip(
      at(
        [
          [575, 40],
          [285, 40],
          [285, 130],
        ],
        seg(t, 0.25, 0.7)
      ),
      210,
      "spring-boot-starter-jetty",
      "bluebox",
      "sm mono"
    );
  g += rect(200, 62, 300, 140, "cmp", 8) + text(350, 84, "JAR 하나", "b");
  g +=
    node(220, 112, 130, 60, swapped ? "내장 Jetty" : "내장 Tomcat", "cmp") +
    node(370, 112, 110, 60, "앱", "box");
  return g;
}

function proxy(t: number, native: boolean): string {
  const p = seg(t, 0, 0.7);
  const x = 70 + 495 * p;
  const past = x > 290;
  const f = seg(t, 0.7, 1);
  let g =
    arrow(122, 120, 238, 120, "wire hot") +
    arrow(352, 120, 478, 120, "wire hot");
  if (p < 1)
    g += chip(
      [x, 120],
      56,
      past ? "http" : "https",
      past ? "box" : "bluebox",
      "sm mono"
    );
  if (past && !(native && f >= 1)) {
    const hy = native ? 62 + 58 * f : 62 + 130 * f;
    g += chip(
      [Math.min(x, 565), hy],
      200,
      "X-Forwarded-Proto: https",
      f && !native ? "off" : "bluebox",
      "sm mono"
    );
  }
  g += node(20, 95, 100, 50, "클라이언트");
  g += node(240, 95, 110, 50, "Nginx", "cmp");
  g += node(
    480,
    95,
    170,
    50,
    "Spring Boot",
    t > 0.85 ? (native ? "cmp" : "off") : "box",
    native ? "NATIVE" : "NONE"
  );
  if (t > 0.85)
    g += text(
      565,
      172,
      "앱이 보는 스킴 " + (native ? "https" : "http"),
      native ? "sm b" : "sm hot b"
    );
  return g;
}

export const viz: NetViz = {
  title:
    "서버가 앱을 품는 구조에서 앱이 서버를 품는 구조로, 프록시 뒤 헤더 해석",
  label:
    "WAR 를 외부 Tomcat 에 올리던 방식에서 JAR 하나를 java -jar 로 실행하면 내장 Tomcat 이 뜨는 방식으로 바뀌고, starter 를 바꿔 Jetty 로 교체하며, Nginx 뒤에서 server.forward-headers-strategy 가 NONE 이면 앱이 HTTPS 를 HTTP 로 오해하고 NATIVE 로 켜면 바로잡히는 과정",
  W: 680,
  H: 240,
  scenes() {
    return [
      scene("WAR 는 따로 떠 있는 Tomcat 안으로 배포됩니다.", deploy),
      scene(
        "JAR 를 java -jar 로 실행하면 안에 든 Tomcat 이 같이 올라와 8080 으로 받습니다.",
        jar
      ),
      scene(
        "starter 를 Tomcat 에서 Jetty 로 바꾸면 내장 서버가 교체됩니다.",
        jetty
      ),
      scene(
        "기본값 NONE 이면 앱이 X-Forwarded-Proto 를 무시해 HTTPS 를 HTTP 로 봅니다.",
        t => proxy(t, false),
        12
      ),
      scene(
        "NATIVE 로 켜면 앱이 X-Forwarded-Proto 를 받아 HTTPS 로 압니다.",
        t => proxy(t, true),
        12
      ),
    ];
  },
};
