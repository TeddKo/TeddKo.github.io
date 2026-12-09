import { type NetViz, type Scene } from "./svg.ts";
import { flow, head, lines, row } from "./honoKit.ts";

export const viz: NetViz = {
  title: "같은 GET /users/:id, 검증이 붙는 자리가 다르다",
  label:
    "Express 핸들러 안 검증, Hono zValidator 와 RPC, Fastify JSON Schema, Elysia t 스키마, NestJS 파이프와 DTO 가 검증과 타입을 얻는 방식",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("Express: 내장 검증이 없습니다") +
          flow(
            40,
            [
              { t: "route 핸들러" },
              {
                t: "Params.safeParse(req.params)",
                s: ["zod 를 직접 호출"],
                cls: "cmp",
              },
              { t: "실패 시 400" },
            ],
            60,
            20,
            640,
            34
          ) +
          lines(20, 150, [
            "검증이 핸들러 안에 들어갑니다.",
            "타입 안전성도 req.params 를 다루는 개발자 몫입니다.",
          ]),
        caption:
          "Express 는 검증이 핸들러 안에 들어가고, 타입 안전성도 개발자가 챙깁니다.",
      },
      {
        svg:
          head("Hono: 검증 미들웨어가 입력 타입을 핸들러에 넘깁니다") +
          flow(
            40,
            [
              { t: "zValidator", s: ['("param", schema)'], cls: "cmp" },
              { t: 'c.req.valid("param")', s: ["입력 타입"] },
              { t: "c.json()", s: ["응답 타입"] },
            ],
            60,
            20,
            640,
            34
          ) +
          lines(20, 150, [
            "@hono/zod-validator 말고도 Standard Schema 를 지원하는",
            "@hono/standard-validator 의 sValidator 로 Zod, Valibot, ArkType 을 쓸 수 있습니다.",
          ]),
        caption:
          "Hono 는 라우트 정의에 검증이 붙고, 검증 대상은 param 처럼 지정합니다.",
      },
      {
        svg:
          head("Hono RPC: 서버 타입을 클라이언트로") +
          flow(
            40,
            [
              { t: "서버", s: ["export type AppType"], cls: "cmp" },
              { t: "클라이언트", s: ["hc<AppType>(url)"] },
              { t: "컴파일러 검사", s: ["호출 인자 = 검증 스키마?"] },
            ],
            60,
            20,
            640,
            34
          ) +
          lines(20, 150, [
            "응답은 표준 fetch Response 처럼 res.json() 으로 읽습니다.",
            '모노레포라면 서버와 클라이언트 양쪽 tsconfig.json 에 "strict": true 가 필요합니다.',
          ]),
        caption:
          "RPC 는 서버가 AppType 을 내보내고 클라이언트가 hc<AppType>(url) 로 호출하는 방식입니다.",
      },
      {
        svg:
          head("Fastify: 기본은 JSON Schema") +
          row(
            40,
            [
              {
                t: "schema 옵션",
                s: ["body, querystring", "params, headers"],
                cls: "cmp",
              },
              { t: "Ajv v8", s: ["검증", "coerceTypes: 'array'"] },
              { t: "response 스키마", s: ["있으면 직렬화에도 사용"] },
            ],
            76
          ) +
          lines(20, 150, [
            "기본 설정의 coerceTypes: 'array' 덕분에 문자열 파라미터가 스키마 타입으로 바뀝니다.",
            "타입 추론은 타입 프로바이더를 따로 붙여야 얻습니다.",
            "문서에는 json-schema-to-ts, TypeBox, Zod 용이 나옵니다.",
          ]),
        caption:
          "Fastify 는 스키마를 옵션에 넘기면 Ajv 가 검증하고, 타입은 타입 프로바이더가 맡습니다.",
      },
      {
        svg:
          head("Elysia: t 스키마 하나로 검증과 타입") +
          flow(
            40,
            [
              { t: "t.Object(...)", s: ["스키마 하나"], cls: "cmp" },
              { t: "런타임 검증" },
              { t: "컴파일 타입", s: ["핸들러 인자에 추론"] },
              { t: "Eden 클라이언트", s: ["코드 생성 없이", "프론트엔드에서"] },
            ],
            70,
            20,
            640,
            30
          ) +
          lines(20, 150, [
            "Standard Schema 를 지원해서 Zod 나 Valibot 도 됩니다.",
            "서버 타입을 클라이언트와 공유한다는 점에서 Hono RPC 와 Eden 은 같은 계열입니다.",
          ]),
        caption: "t 스키마 하나가 런타임 검증과 컴파일 타입을 겸합니다.",
      },
      {
        svg:
          head("NestJS: 파이프와 DTO") +
          row(
            40,
            [
              {
                t: "전통적인 방식",
                s: [
                  "DTO 클래스에 class-validator",
                  "데코레이터 + ValidationPipe 전역 등록",
                ],
              },
              { t: "잘못된 입력", s: ["message 배열이 담긴 400"], cls: "off" },
            ],
            70
          ) +
          row(
            130,
            [
              {
                t: "NestJS 12",
                s: ["StandardSchemaValidationPipe 추가"],
                cls: "cmp",
              },
              {
                t: "@Body({ schema: createUserSchema })",
                s: [
                  "Zod, Valibot, ArkType 스키마를",
                  "파라미터 데코레이터에 붙임",
                ],
              },
            ],
            70
          ),
        caption:
          "NestJS 12 부터는 데코레이터 방식과 Standard Schema 방식을 둘 다 쓸 수 있습니다.",
      },
    ];
  },
};
