import { arrow, circle, rect, text } from "./svg.ts";
import { along, chip, frames, node, pt, seg, V, type P } from "./skKit.ts";

const inside = (d: P, x: number, w: number) =>
  Math.abs(d[0] - (x + w / 2)) < w / 2;
const container = (tall: boolean) =>
  rect(20, 72, 640, tall ? 170 : 106, "soft", 8) +
  text(38, 90, "서블릿 컨테이너", "sm mut", "start");
const Y = 148;

const springBase = (d: P | null, interceptor: boolean) =>
  container(interceptor) +
  node(40, 100, 100, 64, "Filter", d && inside(d, 40, 100) ? "cmp" : "box") +
  node(
    170,
    100,
    170,
    64,
    "DispatcherServlet",
    d && inside(d, 170, 170) ? "cmp" : "box"
  ) +
  node(
    540,
    100,
    110,
    64,
    "컨트롤러",
    d && inside(d, 540, 110) ? "cmp" : "box"
  ) +
  arrow(140, Y, 169, Y) +
  (interceptor
    ? node(
        395,
        100,
        90,
        64,
        "인터셉터",
        d && inside(d, 395, 90) ? "cmp" : "box"
      ) +
      arrow(340, Y, 394, Y) +
      arrow(485, Y, 539, Y)
    : arrow(340, Y, 539, Y));

const flow = frames(
  8,
  p => {
    const d = along(
      [
        [22, Y],
        [90, Y],
        [255, Y],
        [595, Y],
      ],
      p
    );
    return springBase(d, false) + chip(d);
  },
  "Spring MVC 는 요청을 Filter 에서 중앙의 DispatcherServlet 으로 모아 컨트롤러로 보냅니다."
);

const mapping = frames(
  10,
  p => {
    const q = along(
      [
        [255, 160],
        [255, 205],
      ],
      seg(p, 0, 0.25)
    );
    const back = seg(p, 0.25, 0.5);
    const d = along(
      [
        [255, Y],
        [440, Y],
        [595, Y],
        [440, Y],
        [255, Y],
      ],
      seg(p, 0.55, 1)
    );
    const run = p >= 0.55;
    let g =
      springBase(run ? d : null, true) +
      node(205, 195, 100, 40, "HandlerMapping");
    if (p < 0.25) g += chip(q);
    else if (p < 0.55) {
      g += chip(pt([225, 205], [225, Y], back), "핸들러", "act");
      g += chip(pt([285, 205], [285, Y], back), "인터셉터", "bluebox");
    } else g += chip(d, "", seg(p, 0.55, 1) < 0.5 ? "act" : "bluebox");
    return g;
  },
  "HandlerMapping 이 핸들러와 인터셉터 목록을 돌려주면 요청은 인터셉터를 지나 컨트롤러에 닿고 되돌아옵니다."
);

const plug = (d: P | null, x: number, w: number, l: string) =>
  node(x, 100, w, 64, l, d && inside(d, x, w) ? "cmp" : "box");
const ktorFlow = frames(
  10,
  p => {
    const d = along(
      [
        [54, 142],
        [586, 142],
        [586, 156],
        [54, 156],
      ],
      p
    );
    const back = p > 0.5;
    return (
      rect(244, 76, 284, 98, "soft", 8) +
      text(254, 92, "설치한 플러그인", "sm mut", "start") +
      plug(d, 16, 76, "엔진") +
      plug(d, 106, 130, "ApplicationCall") +
      plug(d, 250, 80, "플러그인") +
      plug(d, 344, 80, "플러그인") +
      plug(d, 438, 84, "Routing") +
      plug(d, 536, 100, "핸들러") +
      arrow(92, 142, 105, 142) +
      arrow(236, 142, 249, 142) +
      arrow(330, 142, 343, 142) +
      arrow(424, 142, 437, 142) +
      arrow(522, 142, 535, 142) +
      chip(d, "", back ? "bluebox" : "act", 6)
    );
  },
  "요청은 설치된 플러그인을 하나 이상 거쳐 핸들러로 가고, 응답은 나가기 전에 플러그인을 다시 거칩니다."
);

const scope = frames(
  10,
  p => {
    const a = seg(p, 0, 0.45);
    const b = seg(p, 0.5, 0.95);
    const overridden = b >= 1;
    let g =
      rect(16, 20, 648, 212, "panel", 8) +
      text(30, 42, "애플리케이션", "h", "start");
    if (a > 0 && a < 1) {
      g += chip(pt([160, 92], [500, 92], a), "", "bluebox");
      g += chip(pt([160, 92], [500, 182], a), "", "bluebox");
    }
    if (b > 0 && !overridden)
      g += chip(pt([160, 182], [500, 182], b), "", "act");
    g +=
      node(40, 70, 120, 44, "전역 설정") +
      node(40, 160, 120, 44, "라우트 B 설정") +
      node(330, 70, 130, 44, "라우트 A") +
      node(330, 160, 130, 44, "라우트 B") +
      circle(500, 92, 11, a >= 1 ? "bluebox" : "panel") +
      circle(500, 182, 11, overridden ? "act" : a >= 1 ? "bluebox" : "panel");
    if (overridden) g += text(545, 186, "우선", "b hot", "start");
    return g;
  },
  "전역에 설치한 설정은 모든 라우트에 적용되고, 라우트에 설치한 설정이 전역 설정보다 우선합니다."
);

const HK: [number, number, number, number, string][] = [
  [20, 100, 120, 64, "onCall"],
  [260, 100, 150, 64, "핸들러"],
  [470, 36, 180, 50, "onCallReceive"],
  [470, 176, 180, 50, "onCallRespond"],
];
const hooks = frames(
  12,
  p => {
    const d = along(
      [
        [30, 132],
        [335, 132],
        [462, 61],
        [335, 132],
        [462, 201],
        [335, 132],
      ],
      p
    );
    const on = (k: number) => {
      const [x, y, w, h] = HK[k];
      return Math.hypot(d[0] - (x + w / 2), d[1] - (y + h / 2)) < w / 2 + 6;
    };
    return (
      text(20, 50, "createApplicationPlugin", "h", "start") +
      HK.map(([x, y, w, h, l], k) =>
        node(x, y, w, h, l, on(k) ? "cmp" : "box")
      ).join("") +
      arrow(140, 132, 259, 132) +
      arrow(410, 118, 469, 70) +
      arrow(410, 146, 469, 192) +
      chip(d)
    );
  },
  "핸들러가 call.receive 를 부르면 onCallReceive 가, call.respond 를 부르면 onCallRespond 가 실행됩니다."
);

export const viz = V(
  "Spring MVC 는 front controller, Ktor 는 플러그인 파이프라인",
  "Spring MVC 의 Filter 와 DispatcherServlet 경로, Ktor 의 플러그인을 거치는 경로와 플러그인 설치 범위",
  250,
  [flow, mapping, ktorFlow, scope, hooks]
);
