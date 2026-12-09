import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { flow, head, lines, row } from "./honoKit.ts";

export const viz: NetViz = {
  title: "라우팅과 미들웨어는 프레임워크마다 모델이 다르다",
  label:
    "Hono 라우터와 양파 구조, Express 의 next 체인과 5 의 변화, Fastify 플러그인 캡슐화, Elysia 체이닝, NestJS 요청 생명주기를 차례로 보여 주는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("Hono: 라우터를 고를 수 있습니다") +
          row(
            44,
            [
              {
                t: "RegExpRouter",
                s: ["라우트를 하나의", "큰 정규식으로", "만들어 매칭"],
              },
              { t: "SmartRouter", s: ["모든 패턴을", "지원"] },
              {
                t: "LinearRouter",
                s: [
                  "등록이 빨라",
                  "요청마다 앱을",
                  "초기화하는",
                  "환경에 맞음",
                ],
              },
              { t: "PatternRouter", s: ["구현이 작음"] },
            ],
            110
          ),
        caption:
          "Hono 는 라우터마다 매칭 방식과 맞는 환경이 다르고, 그중에서 고를 수 있습니다.",
      },
      {
        svg:
          head("Hono: app.use 로 등록하는 양파 구조") +
          rect(20, 36, 300, 220, "soft", 8) +
          text(36, 56, "미들웨어 A  await next() 앞", "b", "start") +
          rect(46, 72, 248, 150, "panel", 8) +
          text(62, 92, "미들웨어 B  await next() 앞", "b", "start") +
          rect(72, 110, 196, 42, "cmp", 6) +
          text(170, 136, "핸들러", "b") +
          text(62, 176, "미들웨어 B  await next() 뒤", "b", "start") +
          text(36, 240, "미들웨어 A  await next() 뒤", "b", "start") +
          lines(
            350,
            70,
            [
              "await next() 앞: 요청이 들어올 때 실행",
              "await next() 뒤: 응답이 나갈 때 실행",
            ],
            "sm",
            20
          ) +
          lines(350, 150, [
            "인증, CORS, 압축, ETag, 로깅은",
            "내장 미들웨어로 제공되고",
            "쓴 것만 번들에 들어갑니다.",
          ]),
        caption: "미들웨어는 await next() 앞뒤에 로직을 두는 양파 구조입니다.",
      },
      {
        svg:
          head("Express: (req, res, next) 체인") +
          flow(
            36,
            [
              { t: "요청" },
              { t: "미들웨어", s: ["(req, res, next)"] },
              { t: "미들웨어", s: ["(req, res, next)"] },
              { t: "핸들러", cls: "cmp" },
            ],
            52,
            20,
            640,
            30
          ) +
          text(20, 122, "async 핸들러가 reject 되면", "b", "start") +
          text(20, 152, "Express 4", "b", "start") +
          flow(
            132,
            [
              { t: "async 핸들러", s: ["reject"], cls: "off" },
              { t: ".catch(next)", s: ["직접 넘겨야 함"] },
              { t: "에러 처리 미들웨어", cls: "box" },
            ],
            44,
            110,
            550,
            34
          ) +
          text(20, 212, "Express 5", "b", "start") +
          flow(
            192,
            [
              { t: "async 핸들러", s: ["거절된 Promise 반환"], cls: "cmp" },
              { t: "에러 처리 미들웨어", cls: "box" },
            ],
            44,
            110,
            550,
            120
          ),
        caption:
          "Express 5 는 거절된 Promise 를 반환하는 핸들러와 미들웨어를 에러 처리 미들웨어로 넘깁니다.",
      },
      {
        svg:
          head(
            "Express 5: path-to-regexp 가 바뀌어 경로 문법이 까다로워졌습니다"
          ) +
          flow(
            40,
            [
              { t: "/*", cls: "off" },
              { t: "/*splat", s: ["와일드카드에 이름을 붙임"], cls: "cmp" },
            ],
            48,
            20,
            640,
            120
          ) +
          flow(
            104,
            [
              { t: "? 선택 표기", cls: "off" },
              { t: "빠짐", cls: "cmp" },
            ],
            48,
            20,
            640,
            120
          ) +
          flow(
            168,
            [
              { t: "파싱되지 않은 req.body", s: ["4: {}"], cls: "off" },
              { t: "undefined", s: ["5"], cls: "cmp" },
            ],
            48,
            20,
            640,
            120
          ),
        caption:
          "async 핸들러는 편해졌지만, 5 로 올릴 때는 경로 문법과 req.body 를 확인해야 합니다.",
      },
      {
        svg:
          head("Fastify: 플러그인과 캡슐화") +
          rect(20, 36, 640, 208, "soft", 8) +
          text(36, 56, "app", "b", "start") +
          rect(46, 68, 330, 160, "panel", 8) +
          text(62, 88, "register 로 만든 플러그인 컨텍스트", "b", "start") +
          rect(62, 104, 140, 36, "box", 6) +
          text(132, 126, "onRequest", "b") +
          rect(212, 104, 140, 36, "box", 6) +
          text(282, 126, "preHandler", "b") +
          rect(62, 160, 290, 44, "cmp", 6) +
          text(207, 187, "하위 라우트", "b") +
          rect(420, 100, 210, 44, "box", 6) +
          text(525, 127, "컨텍스트 밖 라우트", "b") +
          text(525, 170, "훅이 적용되지 않음", "sm mut"),
        caption:
          "훅(onRequest, preHandler 등)과 register 로 만든 플러그인 컨텍스트는 하위 라우트에만 적용됩니다.",
      },
      {
        svg:
          head("Elysia: 메서드 체이닝") +
          flow(
            40,
            [
              { t: "new Elysia()" },
              { t: ".get(...)", s: ["라우트"] },
              { t: "훅", s: ["이어 붙임"] },
              { t: "플러그인", s: ["Elysia 인스턴스"] },
            ],
            52,
            20,
            640,
            30
          ) +
          rect(20, 140, 640, 64, "soft", 8) +
          text(340, 178, "플러그인도 Elysia 인스턴스입니다", "b"),
        caption: "체이닝 한 줄에 라우트와 훅이 이어집니다.",
      },
      {
        svg:
          head("NestJS: 컨트롤러 데코레이터로 라우트 선언") +
          rect(20, 36, 640, 204, "soft", 8) +
          text(
            36,
            58,
            "요청 생명주기의 정해진 자리에 들어가는 것들",
            "b",
            "start"
          ) +
          row(
            76,
            [{ t: "미들웨어" }, { t: "가드" }, { t: "인터셉터" }],
            44,
            36,
            608
          ) +
          row(134, [{ t: "파이프" }, { t: "예외 필터" }], 44, 36, 400, 10) +
          rect(466, 134, 178, 44, "cmp", 6) +
          text(555, 161, "컨트롤러 핸들러", "b") +
          text(
            36,
            214,
            "순서가 아니라 자리의 종류를 나열한 그림입니다",
            "sm mut",
            "start"
          ),
        caption:
          "NestJS 는 컨트롤러 데코레이터로 라우트를 선언하고, 나머지는 생명주기 자리에 들어갑니다.",
      },
    ];
  },
};
