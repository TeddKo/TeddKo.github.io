import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { dot, node, play, seg, type Pt } from "./honoKit.ts";

export const FASTIFY = { get: 89733, post: 69080 };
export const EXPRESS = { get: 67794, post: 44142 };
export const HONO_WORKERS = 402820;
export const ELYSIA_BUN = 210411;
export const HONO_BUN = 168275;

/** 막대 길이. 같은 장면 안에서만 비교한다. */
export const barW = (v: number, max: number, full = 360) =>
  Math.round((v / max) * full);

const fmt = (n: number) => n.toLocaleString("en-US");

/** k 만큼 차오른 막대. 숫자는 다 차오른 뒤에 붙는다. */
const bar = (
  x: number,
  y: number,
  name: string,
  v: number,
  max: number,
  full: number,
  k: number,
  cls = "cmp"
) => {
  const w = barW(v, max, full) * k;
  return (
    text(x, y - 4, name, "sm b mut", "start") +
    rect(x, y, w, 24, cls, 4) +
    (k >= 1 ? text(x + 8, y + 16, fmt(v), "mono sm b", "start") : "")
  );
};

const panels = (): Scene =>
  play("세 자료는 출처, 환경, 단위가 달라 한 축에 놓을 수 없습니다.", 14, t => {
    const k = seg(t, 0, 0.8);
    const P = [
      {
        h: "Fastify 페이지",
        e: "Node.js 단일 인스턴스 · 요청/초",
        b: [
          ["Fastify", FASTIFY.get],
          ["Express", EXPRESS.get],
        ] as [string, number][],
      },
      {
        h: "Hono 문서",
        e: "Cloudflare Workers · M1 · ops/초",
        b: [["Hono", HONO_WORKERS]] as [string, number][],
      },
      {
        h: "Elysia 베타 글",
        e: "Bun · 요청/초",
        b: [
          ["Elysia", ELYSIA_BUN],
          ["Hono", HONO_BUN],
        ] as [string, number][],
      },
    ];
    let g = "";
    P.forEach((p, i) => {
      const x = 10 + i * 228;
      g +=
        rect(x, 14, 216, 190, "panel", 8) +
        text(x + 108, 36, p.h, "b") +
        text(x + 108, 54, p.e, "sm mut");
      const max = Math.max(...p.b.map(b => b[1]));
      p.b.forEach(
        (b, j) =>
          (g += bar(
            x + 12,
            90 + j * 48,
            b[0],
            b[1],
            max,
            190,
            k,
            j ? "box" : "cmp"
          ))
      );
    });
    return g;
  });

const duel = (): Scene =>
  play(
    "Fastify 5.12.7 대 Express 5.3.0, Node.js 단일 인스턴스, 초당 요청입니다.",
    14,
    t => {
      const k = seg(t, 0, 0.85);
      return (
        text(20, 22, "GET /", "h", "start") +
        text(660, 22, "Fastify 페이지 · illustrative", "sm mut", "end") +
        bar(20, 50, "Fastify", FASTIFY.get, FASTIFY.get, 360, k) +
        bar(20, 90, "Express", EXPRESS.get, FASTIFY.get, 360, k, "box") +
        text(20, 140, "POST /  JSON 본문 에코", "h", "start") +
        bar(20, 168, "Fastify", FASTIFY.post, FASTIFY.get, 360, k) +
        bar(20, 208, "Express", EXPRESS.post, FASTIFY.get, 360, k, "box")
      );
    }
  );

const router = (): Scene =>
  play(
    "라우터만 잰 수치라서 DB 호출과 직렬화 비용은 들어 있지 않습니다.",
    16,
    t => {
      const k = seg(t, 0, 0.5);
      const e = seg(t, 0.6, 1);
      return (
        text(
          20,
          22,
          "Cloudflare Workers · M1 · 라우터 비교 중 최고",
          "h",
          "start"
        ) +
        bar(20, 70, "Hono", HONO_WORKERS, HONO_WORKERS, 330, k) +
        (e > 0
          ? node(20 + (1 - e) * 400, 120, 90, 28, "DB 호출", "off", "sm") +
            node(120 + (1 - e) * 400, 120, 90, 28, "직렬화", "off", "sm")
          : "") +
        (e >= 1 ? text(230, 139, "들어 있지 않음", "sm mut", "start") : "")
      );
    }
  );

const bottleneck = (): Scene => {
  const S = [
    { n: "프레임워크", w: 6, c: "bluebox" },
    { n: "DB", w: 40, c: "cmp" },
    { n: "외부 호출", w: 30, c: "cmp" },
    { n: "직렬화", w: 24, c: "cmp" },
  ];
  const X0 = 20;
  const FULL = 620;
  const xs = S.reduce<number[]>(
    (a, s, i) => [...a, a[i] + (s.w / 100) * FULL],
    [X0]
  );
  return play(
    "요청이 지나가는 시간만큼 막대가 차오르고 대부분은 프레임워크 밖에서 쓰입니다.",
    32,
    t => {
      const x = X0 + FULL * seg(t, 0, 0.9);
      let g = node(X0, 90, FULL, 14, "", "panel");
      S.forEach((s, i) => {
        const w = Math.max(0, Math.min(x, xs[i + 1]) - xs[i]);
        if (w > 0) g += rect(xs[i], 90, w, 14, s.c, 3);
        const mx = i ? (xs[i] + xs[i + 1]) / 2 : X0;
        g += text(mx, i ? 84 : 74, s.n, "b", i ? "middle" : "start");
        if (x >= xs[i + 1])
          g += text(mx, 128, s.w + "%", "mono sm b", i ? "middle" : "start");
      });
      return (
        g +
        dot([x, 97] as Pt, "act", 6) +
        text(340, 190, "대기 비율은 예시", "sm mut")
      );
    }
  );
};

export const viz: NetViz = {
  title: "성능 수치는 출처와 환경을 같이 읽어야 한다",
  label:
    "Fastify 와 Hono 와 Elysia 가 각자 게시한 벤치마크 막대가 각자의 축에서 차오르는 모습과, 요청이 프레임워크를 지나 DB, 외부 호출, 직렬화에서 오래 머무는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [panels(), duel(), router(), bottleneck()];
  },
};
