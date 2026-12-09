import { arrow, type NetViz, type Scene } from "./svg.ts";
import { head, lines, row, type Chip } from "./honoKit.ts";

const stack = (fw: Chip[], mid: Chip, bottom: Chip[], extra = "") =>
  head("어디 위에서 도는가") +
  row(40, fw) +
  arrow(340, 86, 340, 106, "wire hot") +
  row(108, [mid], 40) +
  arrow(340, 150, 340, 170, "wire hot") +
  row(172, bottom, 44) +
  extra;

export const viz: NetViz = {
  title: "프레임워크 아래에는 Web Standard, Node http, 어댑터 중 하나가 있다",
  label:
    "Hono 와 Elysia 는 Web Standard 위, Express 와 Fastify 는 Node http 위, NestJS 는 어댑터 위에 놓이고 런타임 지원 범위가 갈리는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      {
        svg: stack(
          [
            { t: "Hono", cls: "cmp" },
            { t: "Elysia", cls: "cmp" },
          ],
          { t: "Web Standard Request / Response" },
          [
            { t: "Bun" },
            { t: "Deno" },
            { t: "Cloudflare Workers" },
            { t: "Node.js", s: ["어댑터"] },
          ]
        ),
        caption:
          "Hono 와 Elysia 는 Web Standard Request/Response 위에 있어, 런타임을 바꿔도 코드를 옮기기 쉽습니다.",
      },
      {
        svg: stack(
          [
            { t: "Express", s: ["req, res"], cls: "cmp" },
            { t: "Fastify", s: ["request, reply"], cls: "cmp" },
          ],
          { t: "Node http (IncomingMessage / ServerResponse)" },
          [{ t: "Node.js" }]
        ),
        caption:
          "Express 는 http.IncomingMessage 와 ServerResponse 를 확장한 req, res 위에 있고, Fastify 는 Node http 서버 위에서 자체 request, reply 객체를 줍니다.",
      },
      {
        svg: stack(
          [
            {
              t: "NestJS",
              s: ["모듈, 프로바이더, 파이프, 가드 같은 애플리케이션 구조"],
              cls: "cmp",
            },
          ],
          { t: "ExpressAdapter | FastifyAdapter | NodeAdapter" },
          [{ t: "Node.js" }]
        ),
        caption:
          "NestJS 는 HTTP 계층을 직접 만들지 않고 어댑터에 맡깁니다. NestJS 가 파는 것은 그 위에 얹는 애플리케이션 구조입니다.",
      },
      {
        svg:
          head("Hono 문서에 나오는 실행 환경") +
          row(40, [{ t: "Hono", cls: "cmp" }], 36) +
          row(96, [
            { t: "Cloudflare Workers" },
            { t: "Fastly Compute" },
            { t: "Deno" },
            { t: "Bun" },
            { t: "Vercel" },
          ]) +
          row(
            150,
            [
              { t: "Netlify" },
              { t: "AWS Lambda" },
              { t: "Lambda@Edge" },
              { t: "Node.js", s: ["별도 어댑터로 지원"], cls: "soft" },
            ],
            52
          ) +
          lines(
            20,
            236,
            ["엣지에서 같은 코드를 돌리는 것이 Hono 의 기본 전제입니다."],
            "b"
          ),
        caption:
          "Hono 문서에 나오는 실행 환경이고, Node.js 는 별도 어댑터로 지원합니다.",
      },
      {
        svg:
          head("Elysia: WinterTC 호환") +
          row(40, [{ t: "Elysia", cls: "cmp" }], 36) +
          row(
            96,
            [
              { t: "Bun", s: ["최적화 대상"] },
              { t: "Node.js" },
              { t: "Deno" },
              { t: "Cloudflare Workers" },
              { t: "Vercel" },
            ],
            52
          ) +
          lines(20, 180, [
            "Bun 에 최적화되어 있지만 Bun 전용은 아니라고 문서가 설명합니다.",
            "2.0 베타 글: Node 어댑터는 srvx 와 crossws 를 쓰고 Adapter API 가 공개되었습니다.",
          ]),
        caption: "문서가 설명하는 Elysia 의 실행 환경입니다.",
      },
      {
        svg:
          head("필요한 Node 버전") +
          row(
            40,
            [
              { t: "Express 5.3.0", s: ["Node 18 이상"] },
              {
                t: "NestJS 12",
                s: ["Node 20.19 이상", "(22.x 라인은 22.12 이상)"],
              },
              { t: "Elysia 2.0.0-rc.4", s: ["npm engines: Node 22.18 이상"] },
            ],
            70
          ) +
          lines(20, 150, [
            "NestJS CLI 는 더 높은 버전을 요구한다고 마이그레이션 가이드에 나옵니다.",
            "Express, Fastify, NestJS 는 기본적으로 Node 서버 프레임워크라서",
            "엣지 런타임에서 쓰려면 우회로가 필요합니다.",
          ]),
        caption: "Node 에서 돌릴 때 요구되는 최소 버전입니다.",
      },
    ];
  },
};
