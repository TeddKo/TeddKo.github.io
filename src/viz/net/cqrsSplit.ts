import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
type Tok = [number, number, string?];
type St = {
  w: number;
  r: number;
  mode?: "sep" | "same" | "out";
  s?: number;
  hl?: string[];
  tok?: Tok[];
};

const CMD: Pt[] = [
  [96, 100],
  [168, 52],
  [292, 46],
  [328, 46],
  [432, 46],
  [470, 46],
];
const QRY: Pt[] = [
  [80, 144],
  [168, 200],
  [292, 210],
  [468, 210],
];
const RESP: Pt[] = [
  [468, 210],
  [292, 210],
  [170, 222],
  [50, 146],
];
const EVT: Pt[] = [
  [555, 76],
  [555, 184],
];

const pts = (p: Pt[]) => moveAlong(p, 60, (x, y): Pt => [x, y]);
const at = (a: Pt[], t: number): Pt => a[Math.max(0, Math.round(t * 60) - 1)];

const bx = (
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  s: string,
  t = "b"
) =>
  (c === "cmp" ? rect(x, y, w, h, "box", 6) : "") +
  rect(x, y, w, h, c, 6) +
  text(x + w / 2, y + h / 2 + 4, s, t);

function store(y: number, label: string, n: number, c: string, fill: string) {
  let g =
    (c === "cmp" ? rect(470, y, 170, 52, "box", 6) : "") +
    rect(470, y, 170, 52, c, 6) +
    text(480, y + 19, label, "sm b", "start") +
    text(630, y + 19, n + "건", "sm b", "end");
  for (let i = 0; i < 5; i++)
    g += rect(480 + i * 32, y + 30, 26, 12, i < n ? fill : "panel", 3);
  return g;
}

function draw(st: St): string {
  const mode = st.mode ?? "sep";
  const hl = (k: string) => (st.hl?.includes(k) ? "cmp" : "box");
  const flip = mode === "out" && (st.s ?? 0) >= 0.5;
  const same = mode === "same" || (mode === "out" && !flip);
  let g = "";
  if (mode === "same") g += rect(458, 8, 194, 246, "soft", 8);
  if (mode === "out" && (st.s ?? 0) > 0) {
    const s = st.s ?? 0;
    const h1 = lerp(123, 78, s);
    const h2 = lerp(123, 72, s);
    g += rect(458, 8, 194, h1, "soft", 8);
    g += rect(458, 254 - h2, 194, h2, "soft", 8);
  }
  if (same) g += text(555, 136, "같은 DB", "sm mut");
  g += arrow(96, 100, 168, 52) + arrow(80, 144, 168, 200);
  g += arrow(170, 222, 50, 146, "wire blue");
  g += arrow(290, 46, 328, 46) + arrow(430, 46, 468, 46);
  g += line(292, 210, 468, 210);
  if (mode === "sep" || (mode === "out" && (st.s ?? 0) >= 1)) {
    g += arrow(555, 76, 555, 184, "wire hot dash");
    g += text(565, 134, "이벤트", "sm hot", "start");
  }
  g += bx(16, 100, 90, 44, "box", "클라이언트");
  g += bx(170, 24, 120, 44, "box", "Command Handler", "sm b");
  g += bx(330, 24, 100, 44, "box", "도메인 모델");
  g += bx(170, 188, 120, 44, "box", "Query Handler", "sm b");
  g += store(
    22,
    same ? "쓰기용 모델" : "쓰기 저장소",
    st.w,
    hl("store"),
    "act"
  );
  g += store(
    186,
    mode === "sep" ? "읽기 모델" : same ? "조회용 모델" : "읽기 저장소",
    st.r,
    hl("read"),
    "bluebox"
  );
  st.tok?.forEach(([x, y, c]) => {
    g +=
      c === "row"
        ? rect(x - 8, y - 5, 16, 10, "bluebox", 2)
        : circle(x, y, 6, c ?? "act");
  });
  return g;
}

const sc = (steps: string[], caption: string, stepMs = 80): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export const viz: NetViz = {
  title: "CQRS: 갱신 모델과 조회 모델을 나눈다",
  label:
    "CQRS 에서 명령은 도메인 모델을 거쳐 쓰기 저장소에 반영되고 이벤트로 읽기 모델이 갱신되며 조회는 읽기 모델에서 응답하고, 이벤트가 닿기 전에는 읽기 모델이 이전 상태이며, 같은 DB 에서 읽기 저장소 분리로 단계가 올라가는 흐름",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const f = (st: St) => draw(st);
    const A = [
      ...moveAlong(CMD, 9, (x, y) => f({ w: 0, r: 0, tok: [[x, y]] })),
      f({ w: 1, r: 0, hl: ["store"] }),
      ...moveAlong(EVT, 4, (x, y) => f({ w: 1, r: 0, tok: [[x, y]] })),
      f({ w: 1, r: 1, hl: ["read"] }),
    ];
    const C = [
      ...moveAlong(QRY, 6, (x, y) =>
        f({ w: 1, r: 1, tok: [[x, y, "bluebox"]] })
      ),
      ...moveAlong(RESP, 6, (x, y) =>
        f({ w: 1, r: 1, hl: ["read"], tok: [[x, y, "row"]] })
      ),
    ];
    const qp = pts(QRY);
    const rp = pts(RESP);
    const D = [
      ...moveAlong(CMD, 6, (x, y) => f({ w: 1, r: 1, tok: [[x, y]] })),
      f({ w: 2, r: 1, hl: ["store"] }),
      ...tween(5, t =>
        f({
          w: 2,
          r: 1,
          tok: [
            [555, lerp(76, 184, 0.6 * t)],
            [...at(qp, t), "bluebox"] as Tok,
          ],
        })
      ),
      ...tween(5, t =>
        f({
          w: 2,
          r: t === 1 ? 2 : 1,
          hl: ["read"],
          tok: [
            ...(t < 1 ? [[555, lerp(76, 184, 0.6 + 0.4 * t)] as Tok] : []),
            [...at(rp, t), "row"] as Tok,
          ],
        })
      ),
    ];
    const E = [
      f({ w: 2, r: 2, mode: "same" }),
      ...tween(8, t =>
        f({
          w: 2,
          r: 2,
          mode: "same",
          tok: [[...at(pts(CMD), t)], [...at(qp, t), "bluebox"] as Tok],
        })
      ),
      f({ w: 3, r: 3, mode: "same", hl: ["store", "read"] }),
      ...moveAlong(RESP, 5, (x, y) =>
        f({ w: 3, r: 3, mode: "same", hl: ["read"], tok: [[x, y, "row"]] })
      ),
    ];
    const F = [
      ...tween(7, t => f({ w: 3, r: 3, mode: "out", s: t })),
      f({ w: 4, r: 3, mode: "out", s: 1, hl: ["store"] }),
      ...moveAlong(EVT, 4, (x, y) =>
        f({ w: 4, r: 3, mode: "out", s: 1, tok: [[x, y]] })
      ),
      f({ w: 4, r: 4, mode: "out", s: 1, hl: ["read"] }),
    ];
    return [
      sc(A, "명령은 쓰기 저장소에 닿고 이벤트가 읽기 모델을 갱신합니다."),
      sc(C, "조회는 읽기 모델이 조인 없이 바로 응답합니다."),
      sc(D, "이벤트가 닿기 전에는 읽기 모델이 이전 상태입니다."),
      sc(E, "같은 DB 에서 코드로만 나눌 수도 있습니다."),
      sc(F, "읽기 저장소를 따로 분리하면 이벤트로 이어 줍니다."),
    ];
  },
};
