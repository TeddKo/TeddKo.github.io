import { lerp, rect, text } from "./svg.ts";
import { along, frames, node, pill, pt, seg, V, type P } from "./skKit.ts";

/** 바깥 블록, 중간 블록, 가장 안쪽 매칭 노드를 중첩 상자로 그린다. */
const nest = (outer: string, mid: string, inner: string, hot: boolean) =>
  rect(16, 30, 648, 206, "panel", 8) +
  text(30, 52, outer, "sm b", "start") +
  rect(150, 70, 500, 148, "soft", 8) +
  text(164, 92, mid, "sm b", "start") +
  node(330, 106, 300, 64, inner, hot ? "cmp" : "box");

const LANE = 150;

const ktor = frames(
  14,
  p => {
    const d: P = along(
      [
        [60, LANE],
        [480, LANE],
      ],
      seg(p, 0.05, 0.8)
    );
    const inMid = d[0] >= 150;
    const inInner = d[0] >= 340;
    const done = p >= 0.8;
    return (
      nest("routing { }", 'route("/users")', 'get("{id}")', done) +
      (done ? pill([480, 200], 110, "id = 42", "bluebox") : "") +
      pill(
        d,
        inInner ? 40 : inMid ? 56 : 96,
        inInner ? "42" : inMid ? "/42" : "/users/42",
        "act"
      )
    );
  },
  "요청 경로가 중첩한 블록을 따라 내려가며 세그먼트가 이어 붙고, 경로 파라미터가 채워집니다."
);

const params = frames(
  14,
  p => {
    const ks = [0, 1, 2];
    const T = ks.map(k => seg(p, 0.05 + k * 0.1, 0.55 + k * 0.1));
    const names = ["{login}", "{login?}", "{...}"];
    const reqs = ["/users/kim", "/users", "/users/a/b"];
    const subs = ["login = kim", "login 없음", "나머지 경로"];
    const xs = [20, 250, 480];
    let g = text(340, 40, 'route("/users")', "sm b");
    ks.forEach(k => {
      g += node(xs[k], 56, 180, 64, names[k], T[k] >= 1 ? "cmp" : "box");
      if (T[k] >= 1) g += text(xs[k] + 90, 112, subs[k], "sm mut");
    });
    ks.forEach(k => {
      const c = pt([xs[k] + 90, 220], [xs[k] + 90, 160], T[k]);
      g += pill(c, 110, reqs[k], T[k] >= 1 ? "bluebox" : "act");
    });
    return g;
  },
  "경로 파라미터는 {login}, 선택 파라미터는 {login?}, 나머지 경로는 {...} 로 표현합니다."
);

const spring = frames(
  14,
  p => {
    const d: P = along(
      [
        [60, LANE],
        [480, LANE],
      ],
      seg(p, 0.05, 0.8)
    );
    const inMid = d[0] >= 150;
    const inInner = d[0] >= 340;
    const done = p >= 0.8;
    return (
      nest(
        "UserController",
        '@RequestMapping("/users")',
        '@GetMapping("/{id}")',
        done
      ) +
      (done ? pill([480, 200], 190, "@PathVariable id = 42", "bluebox") : "") +
      pill(
        d,
        inInner ? 40 : inMid ? 56 : 96,
        inInner ? "42" : inMid ? "/42" : "/users/42",
        "act"
      )
    );
  },
  "Spring 은 어노테이션이 컨트롤러 메서드를 HTTP 에 매핑하고, @PathVariable 이 경로 값을 파라미터에 바인딩합니다."
);

const extract = frames(
  12,
  p => {
    const t = seg(p, 0.15, 0.85);
    const ids = ["A", "B", "C"];
    let g =
      rect(16, 30, lerp(648, 330, t), 206, "panel", 8) +
      text(30, 52, "routing { }", "sm b", "start") +
      (t > 0.3 ? text(540, 52, "Route 의 확장 함수", "sm b") : "");
    ids.forEach((id, i) => {
      const y = 70 + i * 52;
      const x = lerp(50, 440, t);
      g += node(x, y, 180, 40, "라우트 " + id, t >= 1 ? "cmp" : "box");
      if (t > 0.3) g += node(50, y, 100, 40, id + "()", "box");
    });
    return g;
  },
  "라우트를 Route 의 확장 함수로 빼면 최상위 블록을 짧게 유지할 수 있습니다."
);

export const viz = V(
  "Ktor 는 중첩한 라우트 블록이 경로를 만들고, Spring 은 어노테이션이 매핑한다",
  "Ktor 의 routing 블록 중첩과 경로 파라미터 표기, Spring 어노테이션 매핑과 PathVariable 바인딩, Route 확장 함수로 라우트 분리",
  250,
  [ktor, params, spring, extract]
);
