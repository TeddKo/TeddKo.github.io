import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { flow, head, lines, row } from "./honoKit.ts";

export const viz: NetViz = {
  title: "NestJS 만 DI 와 모듈 구조를 프레임워크가 제공한다",
  label:
    "NestJS 모듈에 프로바이더를 등록하고 생성자로 주입받는 과정과, 나머지 네 프레임워크가 의존성을 전달하는 방식",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg:
          head("NestJS: @Module 에 등록합니다") +
          rect(20, 36, 640, 190, "soft", 8) +
          text(
            36,
            58,
            "@Module({ controllers, providers })  AppModule",
            "b",
            "start"
          ) +
          row(
            80,
            [
              { t: "UsersController", s: ["controllers"] },
              {
                t: "UsersService",
                s: ["providers", "@Injectable()"],
                cls: "cmp",
              },
            ],
            100,
            36,
            608
          ),
        caption: "@Injectable() 프로바이더를 @Module 에 등록합니다.",
      },
      {
        svg:
          head("NestJS: 생성자로 주입받습니다") +
          flow(
            50,
            [
              { t: "UsersService", s: ["@Injectable()"], cls: "cmp" },
              { t: "constructor", s: ["private readonly users: UsersService"] },
              { t: "UsersController", s: ["this.users.find(id)"] },
            ],
            80,
            20,
            640,
            40
          ),
        caption: "컨트롤러는 생성자에서 서비스를 받아 씁니다.",
      },
      {
        svg:
          head("NestJS: 기능 단위로 모듈을 나눕니다") +
          row(
            44,
            [
              { t: "기능 A 모듈", s: ["controllers", "providers"], cls: "cmp" },
              { t: "기능 B 모듈", s: ["controllers", "providers"], cls: "cmp" },
              { t: "기능 C 모듈", s: ["controllers", "providers"], cls: "cmp" },
            ],
            80
          ) +
          lines(20, 170, [
            "모듈을 나누는 규약이 있어서 팀이 커져도 구조가 비슷하게 유지됩니다.",
            "프레임워크 차원에서 구조를 밀어 주는 쪽에 가깝습니다.",
          ]),
        caption: "구조가 규약으로 강제되는 것이 NestJS 의 차별점입니다.",
      },
      {
        svg:
          head("Fastify: decorate 와 플러그인 캡슐화") +
          flow(
            50,
            [
              { t: "서비스" },
              { t: "decorate", s: ["인스턴스에 서비스를 붙임"], cls: "cmp" },
              { t: "플러그인 캡슐화", s: ["의존성을 전달"] },
            ],
            80,
            20,
            640,
            40
          ),
        caption:
          "Fastify 에는 내장 DI 컨테이너가 없고, decorate 로 인스턴스에 서비스를 붙입니다.",
      },
      {
        svg:
          head("Hono 와 Express: 내장 DI 컨테이너 없음") +
          row(
            44,
            [
              { t: "Hono", s: ["c.set / c.get", "app.use"] },
              { t: "Express", s: ["app.locals", "모듈 함수 인자"] },
            ],
            80
          ) +
          lines(
            20,
            160,
            [
              "구성을 코드에서 전부 읽을 수 있고 가볍지만,",
              "구조를 세우는 일은 팀이 해야 합니다.",
            ],
            "b"
          ),
        caption: "Hono 는 c.set, Express 는 app.locals 로 값을 넘깁니다.",
      },
    ];
  },
};
