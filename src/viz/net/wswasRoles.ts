import { line, rect, text, type NetViz } from "./svg.ts";
import { at, chip, node, scene, seg, type Pt } from "./wswasKit.ts";

const Y = 110;
const CL: Pt = [65, Y];
const NG: Pt = [270, Y];
const SB: Pt = [550, Y];

type St = {
  dots?: string;
  web?: boolean;
  was?: boolean;
  api?: boolean;
  bar?: number;
};

function stage(s: St): string {
  let g =
    line(110, Y, 210, Y, "wire") +
    line(330, Y, 440, Y, "wire") +
    (s.dots ?? "");
  g += node(20, Y - 25, 90, 50, "클라이언트");
  g += node(210, Y - 25, 120, 50, "Nginx");
  g +=
    rect(440, Y - 55, 220, 110, "box", 6) +
    text(550, Y - 36, "Spring Boot", "b");
  g += rect(470, Y + 12, 160, 8, "panel", 3);
  if (s.bar) g += rect(470, Y + 12, 160 * s.bar, 8, "act", 3);
  g += chip([270, Y + 52], 80, "웹 서버", s.web ? "act" : "box");
  g += chip([505, Y - 8], 66, "WAS", s.was ? "act" : "box");
  g += chip([595, Y - 8], 76, "API 서버", s.api ? "act" : "box");
  return g;
}

function bars(t: number): string {
  const base = 190;
  const h = 28;
  const cols: [number, string[], string][] = [
    [190, ["서블릿", "JSP"], "Tomcat"],
    [490, ["서블릿", "JSP", "EJB", "JMS", "JTA"], "WildFly · WebLogic · JEUS"],
  ];
  let g = "";
  cols.forEach(([cx, items, name]) => {
    items.forEach((s, i) => {
      const p = seg(t, i * 0.17, i * 0.17 + 0.2);
      const y = base - i * h - h * p;
      g += rect(cx - 70, y, 140, h * p, i < 2 ? "box" : "cmp", 4);
      if (p === 1) g += text(cx, y + 18, s, "b");
    });
    g += text(cx, base + 24, name, "b");
  });
  return g;
}

function versions(t: number): string {
  const out = t > 0.5;
  const x = out ? 470 - 170 * seg(t, 0.5, 1) : 165 + 305 * seg(t, 0, 0.5);
  let g =
    line(340, 70, 340, 190, "wire dash") + text(340, 52, "Jakarta EE 9", "b");
  g +=
    rect(30, 70, 270, 120, "box", 8) +
    rect(380, 70, 270, 120, out ? "off" : "cmp", 8);
  g +=
    text(165, 94, "Tomcat 9 이하", "b") +
    text(165, 112, "Spring Boot 2", "sm mut");
  g +=
    text(515, 94, "Tomcat 10 이상", "b") +
    text(515, 112, "Spring Boot 3", "sm mut");
  g += chip([165, 140], 70, "javax.*", "box", "sm mono");
  g += chip([515, 140], 80, "jakarta.*", "box", "sm mono");
  g += chip([x, 172], 70, "javax.*", "act", "sm mono");
  if (out) g += text(515, 214, "클래스 못 찾음", "sm hot b");
  return g;
}

export const viz: NetViz = {
  title:
    "웹 서버, WAS, API 서버의 역할 구분과 Tomcat 의 범위, javax 와 jakarta",
  label:
    "정적 파일 요청은 Nginx 가 내주고 주문 요청은 Spring Boot 가 코드를 실행해 JSON 으로 응답해 WAS 이자 API 서버가 되며, Tomcat 과 풀 스택 서버의 범위 차이, javax 에서 jakarta 로 바뀐 패키지 충돌을 보여 줍니다",
  W: 680,
  H: 240,
  scenes() {
    const req = (p: Pt, w: number, l: string) =>
      chip(p, w, l, "bluebox", "sm mono");
    return [
      scene("정적 파일은 웹 서버가 바로 내줍니다.", t => {
        const out = at([CL, NG], seg(t, 0, 0.4));
        const back = at([NG, CL], seg(t, 0.55, 1));
        return stage({
          web: t > 0.4,
          dots:
            t < 0.5
              ? req(out, 84, "/logo.png")
              : chip(back, 70, "logo.png", "box"),
        });
      }),
      scene("동적 요청은 웹 서버를 거쳐 WAS 에서 코드로 실행됩니다.", t => {
        const p = at([CL, SB], seg(t, 0, 0.6));
        return stage({
          web: t > 0.15 && t < 0.5,
          was: t > 0.6,
          bar: seg(t, 0.6, 1),
          dots:
            t < 0.62 ? chip(p, 104, "/orders/1001", "bluebox", "sm mono") : "",
        });
      }),
      scene(
        "같은 Spring Boot 가 JSON 을 돌려주면 WAS 이면서 API 서버입니다.",
        t => {
          const p = at([SB, CL], seg(t, 0.1, 1));
          return stage({
            web: t > 0.4 && t < 0.7,
            was: true,
            api: t > 0.1,
            bar: 1,
            dots: t > 0.1 ? chip(p, 64, "JSON", "act", "sm mono") : "",
          });
        }
      ),
      scene(
        "Tomcat 은 서블릿과 JSP 까지, 애플리케이션 서버는 EJB, JMS, JTA 까지 얹습니다.",
        bars,
        12
      ),
      scene(
        "Jakarta EE 9 를 경계로 패키지 이름이 갈려 짝이 안 맞으면 클래스를 못 찾습니다.",
        versions
      ),
    ];
  },
};
