import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, cum, dot, node, play, seg, type Pt } from "./honoKit.ts";

function onion(): Scene {
  const path: Pt[] = [
    [205, 28],
    [205, 43],
    [250, 73],
    [355, 133],
    [445, 80],
    [475, 43],
    [475, 28],
  ];
  const c = cum(path);
  const ox = 170;
  return play(
    "미들웨어는 await next() 앞뒤로 핸들러를 양파처럼 감쌉니다.",
    14,
    t => {
      const lit = (i: number) => (t >= c[i] ? "hot" : "mut");
      return (
        rect(20 + ox, 28, 300, 210, "panel", 8) +
        rect(50 + ox, 58, 240, 150, "panel", 8) +
        rect(110 + ox, 100, 150, 66, t >= c[3] ? "cmp" : "box", 6) +
        text(55 + ox, 46, "A 앞", "b " + lit(1), "start") +
        text(92 + ox, 72, "B 앞", "b " + lit(2), "start") +
        text(185 + ox, 156, "핸들러", "b") +
        text(278 + ox, 72, "B 뒤", "b " + lit(4), "end") +
        text(285 + ox, 46, "A 뒤", "b " + lit(5), "end") +
        text(35 + ox, 8, "요청", "sm mut") +
        text(305 + ox, 8, "응답", "sm mut") +
        dot(along(path, t), "act")
      );
    }
  );
}

function chain(): Scene {
  const lane = (y: number, label: string, t: number, viaCatch: boolean) => {
    const m = y + 33;
    const pts: Pt[] = viaCatch
      ? [
          [381, m],
          [513, m],
          [625, m],
        ]
      : [
          [381, m],
          [625, m],
        ];
    const a = along(
      [
        [48, m],
        [141, m],
        [251, m],
        [381, m],
      ],
      seg(t, 0, 0.4)
    );
    const done = seg(t, 0.55, viaCatch ? 1 : 0.8);
    const p = t < 0.55 ? a : along(pts, done);
    const bx = [96, 206, 316];
    let g = text(20, y - 10, label, "b", "start");
    g +=
      node(20, y, 56, 40, "요청") +
      node(
        466,
        y,
        94,
        40,
        viaCatch ? ".catch(next)" : "",
        viaCatch ? (done > 0.3 && done < 0.9 ? "cmp" : "box") : "soft",
        "b mono"
      );
    bx.forEach(
      (x, i) =>
        (g += node(
          x,
          y,
          i < 2 ? 90 : 130,
          40,
          i < 2 ? "미들웨어" : "async 핸들러",
          i === 2 && t > 0.4 ? "off" : "box"
        ))
    );
    g += node(580, y, 90, 40, "에러 처리", done >= 1 ? "cmp" : "box");
    [76, 186, 296].forEach(x => (g += line(x, y + 20, x + 20, y + 20, "wire")));
    g +=
      line(446, y + 20, 466, y + 20, "wire") +
      line(560, y + 20, 580, y + 20, "wire");
    if (t > 0.4) g += text(381, y + 58, "reject", "sm hot");
    return g + dot(p, t > 0.4 && t < 0.55 ? "off" : "act");
  };
  return play(
    "Express 5 는 거절된 Promise 를 곧바로 에러 처리 미들웨어로 넘깁니다.",
    12,
    t => lane(46, "Express 4", t, true) + lane(160, "Express 5", t, false)
  );
}

function paths(): Scene {
  const rows: [string, string, string, string][] = [
    ["와일드카드", "/*", "/*splat", "/*"],
    ["선택 표기", "?", "빠짐", "?"],
    ["파싱 안 된 req.body", "{}", "undefined", ""],
  ];
  return play(
    "5 로 올릴 때는 경로 문법과 req.body 를 확인해야 합니다.",
    16,
    t => {
      let g =
        text(280, 22, "Express 4", "sm mut") +
        text(530, 22, "Express 5", "sm mut");
      rows.forEach(([n, a, b, old], i) => {
        const y = 40 + i * 62;
        const m = y + 20;
        const pts: Pt[] = old
          ? i === 0
            ? [
                [120, m],
                [205, m],
                [420, m],
                [395, m],
                [420, m],
                [440, m],
              ]
            : [
                [120, m],
                [205, m],
                [420, m],
                [395, m],
              ]
          : [
              [120, m],
              [205, m],
              [440, m],
            ];
        const c = cum(pts);
        const u = seg(t, i * 0.15, 0.7 + i * 0.15);
        const hit = old ? u >= c[3] : u >= c[2];
        const text5 = old && !hit ? old : b;
        g +=
          text(20, y + 25, n, "b", "start") +
          node(210, y, 140, 40, a, u >= c[1] ? "cmp" : "box", "b mono") +
          node(
            430,
            y,
            220,
            40,
            text5,
            !old
              ? hit
                ? "cmp"
                : "box"
              : i === 0
                ? hit
                  ? "cmp"
                  : "off"
                : "off",
            "b mono"
          ) +
          dot(along(pts, u), u >= c[2] && old && i === 1 ? "off" : "act");
      });
      return g;
    }
  );
}

function fastify(): Scene {
  return play(
    "플러그인 컨텍스트의 훅은 그 하위 라우트에만 걸립니다.",
    10,
    t => {
      const a = along(
        [
          [196, 14],
          [196, 150],
        ],
        seg(t, 0, 0.9)
      );
      const b = along(
        [
          [540, 14],
          [540, 150],
        ],
        seg(t, 0, 0.9)
      );
      return (
        rect(20, 30, 410, 200, "soft", 8) +
        text(36, 50, "플러그인 컨텍스트", "b mut", "start") +
        node(
          40,
          60,
          170,
          30,
          "onRequest",
          a[1] > 75 ? "cmp" : "box",
          "b mono"
        ) +
        node(
          40,
          100,
          170,
          30,
          "preHandler",
          a[1] > 115 ? "cmp" : "box",
          "b mono"
        ) +
        dot(a) +
        node(40, 160, 370, 50, "하위 라우트", t > 0.9 ? "cmp" : "box") +
        dot(b) +
        node(450, 160, 210, 50, "컨텍스트 밖 라우트", t > 0.9 ? "cmp" : "box") +
        (t > 0.9 ? text(555, 135, "훅 없음", "sm mut") : "") +
        text(196, 8, "요청", "sm mut") +
        text(540, 8, "요청", "sm mut")
      );
    }
  );
}

function elysia(): Scene {
  const items = ["new Elysia()", ".get(...)", "훅", "플러그인"];
  const w = 130;
  const gap = 40;
  const xs = items.map((_, i) => 20 + i * (w + gap));
  const pts: Pt[] = xs.map(x => [x + w / 2, 80]);
  return play(
    "체인 끝의 플러그인 자리에 다시 new Elysia() 가 놓입니다.",
    10,
    t => {
      const c = cum(pts);
      let g = "";
      items.forEach((n, i) => {
        g += node(
          xs[i],
          44,
          w,
          44,
          n,
          t >= c[i] - 0.001 && t > 0 ? "cmp" : "box",
          "b mono"
        );
        if (i) g += arrow(xs[i] - gap + 4, 66, xs[i] - 4, 66, "wire hot");
      });
      const k = seg(t, 0.8, 1);
      if (k > 0) {
        g += arrow(xs[3] + w / 2, 92, xs[3] + w / 2, 92 + 34 * k, "wire hot");
        if (k > 0.9)
          g += node(xs[3], 134, w, 44, "new Elysia()", "cmp", "b mono");
      }
      return g + dot(along(pts, Math.min(1, t / 0.8)));
    }
  );
}

function nest(): Scene {
  const slots: [string, number, number, number][] = [
    ["미들웨어", 145, 36, -60],
    ["가드", 280, 36, -60],
    ["인터셉터", 415, 36, -60],
    ["파이프", 212, 190, 60],
    ["예외 필터", 347, 190, 60],
  ];
  return play(
    "점이 컨트롤러 핸들러로 들어가고 둘레의 다섯 자리가 켜집니다.",
    12,
    t => {
      let g = "";
      slots.forEach(([n, x, y, d], i) => {
        const k = seg(t, 0.05, 0.45);
        g += node(x, y + (1 - k) * d, 120, 34, n, k >= 1 ? "cmp" : "box");
      });
      g += node(260, 108, 160, 44, "컨트롤러 핸들러", t > 0.9 ? "cmp" : "box");
      g += dot(
        along(
          [
            [30, 130],
            [250, 130],
          ],
          seg(t, 0.3, 0.9)
        )
      );
      return (
        g +
        text(30, 118, "요청", "sm mut", "start") +
        text(660, 245, "자리의 종류 (순서 아님)", "sm mut", "end")
      );
    }
  );
}

export const viz: NetViz = {
  title: "라우팅과 미들웨어는 프레임워크마다 모델이 다르다",
  label:
    "Hono 의 양파 구조, Express 4 와 5 의 async 에러 전달과 경로 문법 변화, Fastify 플러그인 캡슐화, Elysia 체이닝, NestJS 의 생명주기 자리를 요청이 지나가며 보여 주는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [onion(), chain(), paths(), fastify(), elysia(), nest()];
  },
};
