import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, dot, node, play, seg, type Pt } from "./honoKit.ts";

/** 모듈 박스와 그 안의 controllers, providers 칸. */
const module = (x: number, y: number, name: string, lit: boolean) =>
  rect(x, y, 190, 120, "soft", 8) +
  text(x + 95, y + 18, name, "b mono sm") +
  node(x + 10, y + 36, 80, 30, "controllers", lit ? "cmp" : "box", "sm b") +
  node(x + 100, y + 36, 80, 30, "providers", lit ? "cmp" : "box", "sm b");

function register(): Scene {
  return play(
    "@Injectable() 프로바이더가 @Module 의 providers 에 등록됩니다.",
    10,
    t => {
      const s = along(
        [
          [40, 190],
          [320, 190],
          [320, 109],
        ],
        seg(t, 0, 0.6)
      );
      const c = along(
        [
          [10, 190],
          [120, 190],
          [120, 109],
        ],
        seg(t, 0.15, 0.7)
      );
      return (
        '<g transform="translate(130 0)">' +
        rect(20, 24, 400, 130, "soft", 8) +
        text(36, 44, "AppModule", "b mono", "start") +
        node(40, 62, 160, 70, "", "box") +
        text(120, 78, "controllers", "sm mut") +
        node(240, 62, 160, 70, "", "box") +
        text(320, 78, "providers", "sm mut") +
        (t > 0.7
          ? node(52, 94, 136, 30, "UsersController", "cmp", "sm b mono")
          : "") +
        (t > 0.6
          ? node(252, 94, 136, 30, "UsersService", "cmp", "sm b mono")
          : "") +
        (t <= 0.6
          ? node(
              s[0] - 68,
              s[1] - 15,
              136,
              30,
              "UsersService",
              "act",
              "sm b inv mono"
            )
          : "") +
        (t <= 0.7
          ? node(
              c[0] - 68,
              c[1] - 15,
              136,
              30,
              "UsersController",
              "bluebox",
              "sm b inv mono"
            )
          : "") +
        "</g>"
      );
    }
  );
}

function inject(): Scene {
  return play(
    "서비스가 생성자로 컨트롤러에 들어가고, 요청은 컨트롤러에서 서비스로 갑니다.",
    16,
    t => {
      const inj = along(
        [
          [480, 120],
          [340, 120],
        ],
        seg(t, 0, 0.4)
      );
      const req =
        t < 0.4
          ? [40, 96]
          : along(
              [
                [40, 96],
                [212, 96],
                [212, 56],
                [560, 56],
                [560, 90],
              ],
              seg(t, 0.4, 1)
            );
      return (
        node(220, 80, 140, 80, "", "box") +
        text(290, 100, "UsersController", "b mono sm") +
        node(
          240,
          114,
          100,
          32,
          "constructor",
          t > 0.4 ? "cmp" : "off",
          "sm mono"
        ) +
        node(480, 90, 160, 60, "UsersService", "cmp", "b mono") +
        line(360, 130, 480, 130, "wire faint") +
        dot(inj as Pt, "act") +
        (t >= 0.4
          ? dot(req as Pt, "bluebox") +
            (t > 0.7
              ? text(req[0], req[1] - 12, "find(id)", "sm mono mut")
              : "")
          : "") +
        text(40, 82, "요청", "sm mut", "start")
      );
    }
  );
}

function modules(): Scene {
  return play("기능 A, B, C 가 같은 모양의 모듈 하나씩을 갖습니다.", 10, t => {
    let g = "";
    ["기능 A 모듈", "기능 B 모듈", "기능 C 모듈"].forEach((n, i) => {
      const k = seg(t, i * 0.25, 0.4 + i * 0.25);
      const x = 20 + i * 220;
      g += module(x, 50, n, k >= 1);
      g += dot(
        along(
          [
            [x + 140, 110],
            [x + 50, 110],
          ],
          k
        ),
        "act",
        4
      );
    });
    return g;
  });
}

function fastify(): Scene {
  return play(
    "Fastify 는 decorate 로 인스턴스에 서비스를 붙이고 플러그인 캡슐화로 전달합니다.",
    12,
    t => {
      const s = along(
        [
          [70, 170],
          [260, 112],
        ],
        seg(t, 0, 0.45)
      );
      const d = along(
        [
          [340, 112],
          [470, 145],
        ],
        seg(t, 0.55, 1)
      );
      return (
        node(180, 60, 160, 90, "", t > 0.45 ? "cmp" : "box") +
        text(260, 80, "app 인스턴스", "b sm") +
        rect(400, 50, 260, 150, "soft", 8) +
        text(530, 70, "플러그인", "b sm") +
        node(
          440,
          120,
          180,
          50,
          t > 0.9 ? "서비스" : "",
          t > 0.9 ? "cmp" : "box"
        ) +
        node(s[0] - 45, s[1] - 14, 90, 28, "서비스", "act", "b inv sm") +
        text(260, 172, "decorate", "b mono sm hot") +
        arrow(340, 112, 398, 112, "wire hot") +
        (t >= 0.55 && t < 0.9 ? dot(d, "act", 7) : "")
      );
    }
  );
}

function lightweight(): Scene {
  return play(
    "Hono 는 app.use 와 c.set, c.get 으로, Express 는 app.locals 로 값을 넘깁니다.",
    14,
    t => {
      const row = (y: number) =>
        t < 0.45
          ? along(
              [
                [110, y],
                [230, y],
              ],
              seg(t, 0, 0.4)
            )
          : along(
              [
                [230, y],
                [350, y],
              ],
              seg(t, 0.5, 0.9)
            );
      return (
        text(20, 30, "Hono", "b", "start") +
        text(20, 130, "Express", "b", "start") +
        node(20, 50, 90, 40, "app.use") +
        node(190, 50, 80, 40, "c", t > 0.4 ? "cmp" : "box", "b mono") +
        node(350, 50, 90, 40, "핸들러") +
        text(230, 108, t < 0.45 ? "c.set" : "c.get", "sm mono hot") +
        node(20, 150, 90, 40, "설정") +
        node(
          190,
          150,
          80,
          40,
          "app.locals",
          t > 0.4 ? "cmp" : "box",
          "b mono sm"
        ) +
        node(350, 150, 90, 40, "핸들러") +
        dot(row(84), "act", 5) +
        dot(row(184), "act", 5) +
        text(520, 100, "내장 DI 컨테이너 없음", "sm mut", "start")
      );
    }
  );
}

export const viz: NetViz = {
  title: "NestJS 만 DI 와 모듈 구조를 프레임워크가 제공한다",
  label:
    "NestJS 모듈에 프로바이더를 등록하고 생성자로 주입받는 과정과, Fastify 의 decorate, Hono 의 c.set, Express 의 app.locals 로 의존성을 전달하는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [register(), inject(), modules(), fastify(), lightweight()];
  },
};
