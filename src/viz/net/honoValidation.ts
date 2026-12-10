import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, dot, node, play as playAt, seg } from "./honoKit.ts";

const play = (c: string, n: number, d: (t: number) => string) =>
  playAt(c, n, d, 60);

const Y1 = 94;
const Y2 = 174;

type Opt = {
  gate: string;
  /** 검증이 핸들러 안에 있는 모양 */
  inside?: boolean;
  /** 검증 뒤 입력과 응답에 타입이 붙는 모양 */
  typed?: boolean;
  /** 문자열 파라미터가 숫자로 바뀌는 모양 */
  coerce?: boolean;
  /** 스키마 하나가 검증과 타입으로 갈라지는 모양 */
  schema?: string;
};

/** 올바른 id 7 은 검증을 지나 응답이 되고, 잘못된 id abc 는 400 으로 돌아온다. */
function lanes(caption: string, o: Opt): Scene {
  const gx = o.inside ? 210 : 190;
  const gw = 130;
  const hx = 400;
  return play(caption, 14, t => {
    const v = along(
      [
        [70, Y1 + 10],
        [590, Y1 + 10],
      ],
      seg(t, 0, 0.75)
    );
    const bad =
      t < 0.35
        ? along(
            [
              [70, Y2],
              [gx - 8, Y2],
            ],
            seg(t, 0, 0.35)
          )
        : along(
            [
              [gx - 8, Y2],
              [112, Y2],
            ],
            seg(t, 0.35, 0.6)
          );
    const inGate = v[0] >= gx && v[0] <= gx + gw;
    const typedNow = o.typed && v[0] > gx + gw;
    let g = "";
    if (o.inside)
      g +=
        rect(190, 40, 380, 170, "soft", 8) +
        text(380, 56, "핸들러 함수", "sm mut");
    if (o.schema) {
      g +=
        node(gx, 8, gw, 26, o.schema, "cmp", "b") +
        arrow(gx + gw / 2, 34, gx + gw / 2, 46, "wire hot");
      g +=
        line(gx + gw, 21, hx + 55, Y1 - 20, "wire hot") +
        text(hx + 55, 34, "컴파일 타입", "sm hot");
    }
    g += node(20, Y1 - 14, 50, 28, "7") + node(20, Y2 - 14, 50, 28, "abc");
    g +=
      rect(gx, 44, gw, 164, inGate ? "cmp" : "panel", 8) +
      text(gx + gw / 2, 66, o.gate, "b mono");
    g +=
      rect(hx, Y1 - 20, 110, 40, v[0] >= hx ? "cmp" : "box", 6) +
      text(hx + 55, Y1 - 4, o.inside ? "로직" : "핸들러", "b");
    g += node(
      590,
      Y1 - 20,
      80,
      40,
      o.typed ? "c.json" : "JSON",
      v[0] >= 590 ? (o.typed ? "bluebox" : "cmp") : "box",
      v[0] >= 590 && o.typed ? "b inv" : "b"
    );
    g += dot(v, typedNow ? "bluebox" : "act");
    if (o.coerce)
      g += text(v[0], Y1 + 34, v[0] > gx + gw / 2 ? "7" : "'7'", "sm mono b");
    if (typedNow) g += text(gx + gw + 36, Y1 - 2, "입력 타입", "sm blue");
    const back = t >= 0.35;
    g += dot(bad, back ? "off" : "act");
    if (back) g += text(gx - 40, Y2 - 14, "400", "b hot");
    return g;
  });
}

function rpc(): Scene {
  return play("RPC 는 서버 AppType 으로 컴파일 때 검사합니다.", 16, t => {
    const ty = along(
      [
        [130, 62],
        [540, 62],
      ],
      seg(t, 0, 0.35)
    );
    const ok = along(
      [
        [580, 90],
        [580, 172],
        [90, 172],
        [90, 90],
      ],
      seg(t, 0.4, 1)
    );
    const bad =
      t < 0.7
        ? along(
            [
              [620, 90],
              [620, 214],
              [425, 214],
            ],
            seg(t, 0.4, 0.7)
          )
        : [425, 214];
    return (
      rect(20, 40, 150, 44, "box", 6) +
      text(34, 66, "서버", "b", "start") +
      node(
        520,
        40,
        140,
        44,
        "hc<AppType>",
        t > 0.35 ? "cmp" : "box",
        "b mono"
      ) +
      node(90, 50, 76, 24, "AppType", "cmp", "sm b mono") +
      rect(260, 150, 160, 80, t > 0.5 && t < 0.9 ? "cmp" : "panel", 8) +
      text(340, 222, "컴파일러", "b") +
      (t < 0.35 ? dot(ty, "bluebox") : "") +
      (t >= 0.4
        ? dot(ok) + text(ok[0] + 10, ok[1] + 4, "id 7", "sm mono b", "start")
        : "") +
      (t >= 0.4
        ? dot(bad as [number, number], t < 0.7 ? "act" : "off") +
          text(bad[0] + 10, bad[1] + 4, "id abc", "sm mono b", "start")
        : "") +
      (t >= 0.7 ? text(408, 218, "✕", "b hot") : "")
    );
  });
}

function nest(): Scene {
  return play(
    "12 부터 데코레이터와 Standard Schema 를 둘 다 씁니다.",
    14,
    t => {
      const a = along(
        [
          [70, 100],
          [462, 100],
        ],
        seg(t, 0, 0.75)
      );
      const b =
        t < 0.35
          ? along(
              [
                [70, 130],
                [182, 130],
              ],
              seg(t, 0, 0.35)
            )
          : along(
              [
                [182, 130],
                [112, 130],
              ],
              seg(t, 0.35, 0.6)
            );
      const c = along(
        [
          [70, 215],
          [462, 215],
        ],
        seg(t, 0, 0.75)
      );
      const lit = (p: number[], x: number) =>
        p[0] >= x && p[0] <= x + 230 ? "cmp" : "panel";
      return (
        text(20, 22, "전통", "b mut", "start") +
        text(20, 160, "12", "b mut", "start") +
        node(20, 86, 50, 28, "7") +
        node(20, 116, 50, 28, "abc") +
        node(20, 201, 50, 28, "7") +
        rect(190, 42, 230, 100, lit(a, 190), 8) +
        text(305, 64, "ValidationPipe", "b mono") +
        text(305, 82, "DTO + class-validator", "sm mut") +
        rect(190, 160, 230, 66, lit(c, 190), 8) +
        text(305, 184, "StandardSchemaValidationPipe", "b mono sm") +
        text(305, 202, "Zod · Valibot · ArkType", "sm mut") +
        node(450, 80, 100, 40, "핸들러", a[0] >= 450 ? "cmp" : "box") +
        node(450, 195, 100, 40, "핸들러", c[0] >= 450 ? "cmp" : "box") +
        dot(a) +
        dot(c) +
        dot(b, t >= 0.35 ? "off" : "act") +
        (t >= 0.35
          ? text(150, 122, "400", "b hot") +
            text(130, 156, "message 배열", "sm mut")
          : "")
      );
    }
  );
}

export const viz: NetViz = {
  title: "같은 GET /users/:id, 검증이 붙는 자리가 다르다",
  label:
    "Express 핸들러 안 검증, Hono zValidator 와 RPC, Fastify JSON Schema, Elysia t 스키마, NestJS 파이프와 DTO 로 올바른 id 는 통과하고 잘못된 id 는 400 으로 돌아오는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      lanes("Express 는 검증이 핸들러 안에 있습니다.", {
        gate: "safeParse",
        inside: true,
      }),
      lanes("Hono 는 검증을 지난 입력에 타입이 붙습니다.", {
        gate: "zValidator",
        typed: true,
      }),
      rpc(),
      lanes("Fastify 는 Ajv 가 검증하고 id 를 숫자로 바꿉니다.", {
        gate: "Ajv",
        coerce: true,
      }),
      lanes("Elysia 는 t 스키마 하나로 검증과 타입을 얻습니다.", {
        gate: "런타임 검증",
        schema: "t 스키마 하나",
      }),
      nest(),
    ];
  },
};
