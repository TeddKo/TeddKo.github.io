import { type NetViz, type Scene } from "./svg.ts";
import { head, lines, row } from "./honoKit.ts";

export const LATEST = {
  Hono: "4.13.17",
  Express: "5.3.0",
  Fastify: "5.12.8",
  Elysia: "2.0.0-rc.4",
  NestJS: "12.4.0",
} as const;

const ov = (n: keyof typeof LATEST, date: string, note: string) => [
  { t: n, cls: "cmp" },
  { t: LATEST[n], s: [date] },
  { t: note },
];

const table = () => {
  const rows = [
    ov("Hono", "2026-11-07", "5.0.0-rc.1 이 next 태그"),
    ov("Express", "2026-10-09", "4.x 는 latest-4 태그의 4.22.3"),
    ov("Fastify", "2026-11-02", "6.0.0-alpha.6 이 next 태그"),
    ov("Elysia", "2026-11-08", "1.x 마지막 안정판 1.4.31 (2026-11-05)"),
    ov("NestJS", "2026-11-06", "11.x 는 legacy 태그"),
  ];
  return rows
    .map((r, i) =>
      row(34 + i * 46, [r[0], r[1], { ...r[2], cls: "soft" }], 38, 20, 640, 10)
    )
    .join("");
};

export const viz: NetViz = {
  title: "다섯 프레임워크의 버전 상태 (2026년 11월 기준)",
  label:
    "npm latest 태그 버전과 Hono 보안 수정, Express 5 전환, Fastify 6 alpha, Elysia 2.0 변경, NestJS 12 변경을 차례로 보여 주는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("npm latest 태그") +
          table().replace(
            /y="(\d+)"/g,
            (_, y) => 'y="' + (Number(y) + 8) + '"'
          ),
        caption:
          "Elysia 는 latest 태그가 릴리스 후보를 가리키고, 예제는 1.x 문법입니다.",
      },
      {
        svg:
          head("Hono 4.13.17 (2026년 11월 7일)") +
          row(
            40,
            [
              { t: "4.13.16", s: ["보안 수정이 모임"], cls: "cmp" },
              { t: "5.0.0-rc.0 / rc.1", s: ["2026년 10월 prerelease"] },
            ],
            56
          ) +
          lines(20, 130, [
            "mount() 로 마운트한 접두사 안의 미들웨어를 우회할 수 있던 문제",
            "RegExpRouter 의 와일드카드 미들웨어 누락",
            "validator('form') 의 검증 우회",
            "csrf() 의 text/ping 처리",
          ]) +
          lines(20, 228, ["해당 기능을 쓴다면 올리는 것이 좋습니다."], "b"),
        caption: "4.13.16 의 보안 수정 내용입니다.",
      },
      {
        svg:
          head("Express 5 로의 전환") +
          row(
            40,
            [
              { t: "2024년 9월", s: ["5.0.0 npm 에 올라옴"] },
              { t: "2025년 3월 31일", s: ["공지로 5.1.0 이 latest"] },
              { t: "5.3.0", s: ["2026년 10월 9일 latest"], cls: "cmp" },
            ],
            56
          ) +
          lines(20, 130, [
            "4.x 는 4.22.3 이 latest-4 태그에 있습니다.",
            "공지가 제안한 일정에서는 4.x 의 EOL 이 2026년 10월 1일 이후로 늘어날 수 있다고 했습니다.",
            "마이그레이션은 npx codemod@latest @expressjs/v5-migration-recipe 로 자동화할 수 있습니다.",
          ]),
        caption: "Express 5 는 5.1.0 부터 latest 태그가 되었습니다.",
      },
      {
        svg:
          head("Fastify 5 와 6 alpha") +
          row(
            40,
            [
              { t: "Fastify 5", s: ["2024년 9월"] },
              { t: "5.12.8", s: ["2026년 11월 2일 보안 릴리스"], cls: "cmp" },
              { t: "6.0.0-alpha", s: ["병행, 안정판 아님"], cls: "off" },
            ],
            56
          ) +
          lines(20, 130, [
            "최근 몇 달 5.12.x 에 보안 수정이 연달아 들어갔습니다.",
            "alpha.6 릴리스 노트:",
            "· routerOptions.compile",
            "· 스택이 없는 기본 검증 에러",
            "· 콘텐츠 타입이 응답 스키마에 선언되지 않으면 실패로 처리",
          ]),
        caption: "6 은 아직 안정판이 아닙니다.",
      },
      {
        svg:
          head("Elysia 2.0: 처음부터 다시 쓴 버전 (2026년 7월 30일 베타 글)") +
          row(
            40,
            [
              { t: "AOT 컴파일", s: ["Bun.build, Vite,", "esbuild, rspack"] },
              { t: "TypeBox", s: ["트리 셰이킹"] },
              { t: "번들 크기", s: ["50% 이상 감소"] },
              { t: "시작 시간", s: ["30% 이상 단축"] },
            ],
            70
          ) +
          lines(20, 150, [
            "저자의 환경에서 나온 수치입니다.",
            "1.4.x 는 보안 수정만 나옵니다.",
          ]) +
          lines(
            20,
            200,
            ["위 예제의 1.x 문법을 2.0 에 그대로 옮기면 안 됩니다."],
            "b"
          ),
        caption: "도입할 때는 latest 태그가 가리키는 버전부터 살펴야 합니다.",
      },
      {
        svg:
          head("Elysia 2.0 의 파괴적 변경") +
          row(
            40,
            [
              { t: "훅과 스키마", s: ["핸들러 앞으로 이동"] },
              { t: "onBeforeHandle", s: ["beforeHandle 로"] },
              { t: "resolve", s: ["derive 로"] },
              { t: "에러 응답", s: ["RFC 9457", "application/problem+json"] },
            ],
            70
          ) +
          lines(20, 150, [
            "코드모드(bunx @elysia/codemod@latest)가 대부분을 자동 변환한다고 합니다.",
          ]),
        caption: "에러 응답은 RFC 9457 기반으로 바뀝니다.",
      },
      {
        svg:
          head("NestJS 12 (2026년 8월 27일 npm 에 처음 올라옴, 지금 12.4.0)") +
          lines(20, 54, [
            "코어 패키지가 모두 ESM 으로 배포되지만",
            "CommonJS 앱도 require(esm) 으로 변환 없이 올릴 수 있습니다.",
            "Node 20.19 이상이 필요하고, Standard Schema 지원이 들어왔습니다.",
          ]) +
          row(
            130,
            [
              { t: "@Optional() 상속", cls: "off" },
              { t: "라이프사이클 훅 순서", cls: "off" },
              {
                t: "Terminus",
                s: ["기존 HealthIndicator API 제거"],
                cls: "off",
              },
            ],
            56
          ) +
          lines(20, 214, ["위 세 가지는 파괴적 변경입니다."], "b"),
        caption: "마이그레이션 가이드의 주요 항목입니다.",
      },
      {
        svg:
          head("NestJS 12: 테스트와 12.x 추가 기능") +
          row(
            40,
            [
              {
                t: "Node 24.9 미만",
                s: ["Jest 가 ESM 패키지를", "읽지 못함"],
                cls: "off",
              },
              { t: "Vitest 로 이동", s: ["또는 Node 를 올림"], cls: "cmp" },
            ],
            76
          ) +
          row(
            140,
            [
              { t: "12.3.0", s: ["네이티브 Node HTTP 어댑터"] },
              {
                t: "12.4.0",
                s: ["핸들러가 반환하는 웹 Response 나", "스트림을 보내는 기능"],
              },
            ],
            76
          ),
        caption: "12.3.0 과 12.4.0 에 들어간 기능입니다.",
      },
    ];
  },
};
