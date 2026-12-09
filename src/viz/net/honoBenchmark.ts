import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { flow, head, lines, row } from "./honoKit.ts";

export const FASTIFY = { get: 89733, post: 69080 };
export const EXPRESS = { get: 67794, post: 44142 };
export const HONO_WORKERS = 402820;
export const ELYSIA_BUN = 210411;
export const HONO_BUN = 168275;

/** 막대 길이. 같은 장면 안에서만 비교한다. */
export const barW = (v: number, max: number, full = 360) =>
  Math.round((v / max) * full);

const fmt = (n: number) => n.toLocaleString("en-US");

const bar = (
  y: number,
  name: string,
  v: number,
  max: number,
  unit: string,
  cls = "cmp"
) =>
  text(20, y + 18, name, "b", "start") +
  rect(180, y, barW(v, max), 26, cls, 4) +
  text(180 + barW(v, max) + 8, y + 18, fmt(v) + " " + unit, "mono b", "start");

export const viz: NetViz = {
  title: "성능 수치는 출처와 환경을 같이 읽어야 한다",
  label:
    "Fastify 와 Hono 와 Elysia 가 각자 게시한 벤치마크 수치와 그 조건, 그리고 실제 병목이 프레임워크 밖에 있는 경우를 보여 주는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("공개된 자료는 전부 프레임워크 제작자가 게시한 것입니다") +
          row(
            40,
            [
              { t: "Fastify 벤치마크 페이지", s: ["2026년 11월 1일 갱신"] },
              {
                t: "Node.js 단일 인스턴스",
                s: ["Fastify 5.12.7 대 Express 5.3.0"],
              },
              { t: "초당 요청" },
            ],
            52
          ) +
          row(
            100,
            [
              { t: "Hono 벤치마크 문서" },
              { t: "Cloudflare Workers", s: ["MacBook Pro M1, 라우터만"] },
              { t: "초당 ops" },
            ],
            52
          ) +
          row(
            160,
            [
              { t: "Elysia 2 베타 글" },
              { t: "Bun", s: ["Elysia 대 Hono"] },
              { t: "초당 요청" },
            ],
            52
          ),
        caption: "세 자료의 출처와 환경이 제각각입니다.",
      },
      {
        svg:
          head("Fastify 5.12.7 대 Express 5.3.0, Node.js 단일 인스턴스") +
          text(20, 54, "GET /", "h", "start") +
          bar(62, "Fastify", FASTIFY.get, FASTIFY.get, "요청/초") +
          bar(94, "Express", EXPRESS.get, FASTIFY.get, "요청/초", "box") +
          text(20, 152, "POST /  JSON 본문 에코", "h", "start") +
          bar(160, "Fastify", FASTIFY.post, FASTIFY.get, "요청/초") +
          bar(192, "Express", EXPRESS.post, FASTIFY.get, "요청/초", "box") +
          text(
            20,
            240,
            "차트 스스로 illustrative comparison 이라 부르고 하드웨어, Node 버전, 부하 도구 설정은 밝히지 않습니다.",
            "sm mut",
            "start"
          ),
        caption: "페이지는 실제 라우트로 측정해 보라고 안내합니다.",
      },
      {
        svg:
          head("Hono 벤치마크 문서: benchmarks are only benchmarks") +
          bar(48, "Hono", HONO_WORKERS, HONO_WORKERS, "ops/초") +
          lines(
            20,
            104,
            ["Cloudflare Workers 의 라우터 비교 대상 중 가장 높게 나왔습니다."],
            "b"
          ) +
          lines(20, 150, [
            "MacBook Pro M1 에서 라우터만 비교한 결과입니다.",
            "DB 호출이나 직렬화 비용은 들어 있지 않습니다.",
            "Node.js 와 Bun 결과는 스크린샷으로만 올라와 있습니다.",
          ]),
        caption: "라우터 성능만 잰 수치라서, 서비스 전체의 처리량이 아닙니다.",
      },
      {
        svg:
          head("Elysia 2 베타 글: Bun 에서 초당 요청") +
          bar(48, "Elysia", ELYSIA_BUN, ELYSIA_BUN, "요청/초") +
          bar(84, "Hono", HONO_BUN, ELYSIA_BUN, "요청/초", "box") +
          lines(20, 150, [
            "같은 글에서 저자는 2.0 이 처리량 자체를 크게 올리지는 않을 것이라고 밝힙니다.",
            "개선 대상은 시작 시간, 메모리, 번들 크기입니다.",
          ]),
        caption: "Elysia 저자가 쓴 글의 수치입니다.",
      },
      {
        svg:
          head(
            "실제 서비스에서는 병목이 프레임워크 밖에 있는 경우가 많습니다"
          ) +
          flow(
            44,
            [
              { t: "요청" },
              { t: "프레임워크" },
              { t: "DB", cls: "cmp" },
              { t: "외부 호출", cls: "cmp" },
              { t: "직렬화", cls: "cmp" },
            ],
            52,
            20,
            640,
            30
          ) +
          lines(
            20,
            150,
            [
              "강조한 세 구간이 병목인 경우가 많습니다.",
              "팀의 실제 라우트와 런타임으로 직접 재 보는 쪽이 확실합니다.",
            ],
            "b"
          ),
        caption:
          "프레임워크보다 DB, 외부 호출, 직렬화가 병목인 경우가 많습니다.",
      },
    ];
  },
};
