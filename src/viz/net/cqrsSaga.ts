import {
  arrow,
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
type St = {
  hl?: string[];
  off?: string[];
  ob?: boolean;
  id?: boolean;
  idv?: boolean;
  obv?: boolean;
  obd?: boolean;
  rel?: boolean;
  idhot?: boolean;
  rm?: number;
  rmShow?: boolean;
  tok?: [number, number, string][];
  mark?: [number, number, string];
};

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

function draw(st: St): string {
  const c = (k: string) =>
    st.off?.includes(k) ? "off" : st.hl?.includes(k) ? "cmp" : "box";
  let g = arrow(140, 62, 283, 62) + arrow(395, 62, 538, 62);
  g += text(212, 52, "이벤트", "sm hot") + text(467, 52, "이벤트", "sm hot");
  if (st.rel)
    g +=
      arrow(395, 138, 588, 90, "wire blue") +
      text(500, 104, "릴레이", "sm hot");
  if (st.rmShow)
    g +=
      arrow(85, 84, 300, 194, "wire dash") +
      arrow(340, 84, 340, 194, "wire dash") +
      arrow(595, 84, 380, 194, "wire dash") +
      arrow(140, 214, 283, 214, "wire blue") +
      arrow(283, 232, 140, 232, "wire blue");
  st.tok?.forEach(
    ([x, y, k]) =>
      (g +=
        k === "row"
          ? rect(x - 8, y - 5, 16, 10, "bluebox", 2)
          : circle(x, y, 6, k))
  );
  g +=
    bx(30, 40, 110, 44, c("a"), "주문") +
    bx(285, 40, 110, 44, c("b"), "결제") +
    bx(540, 40, 110, 44, c("c"), "배송");
  if (st.ob) {
    g +=
      rect(285, 120, 110, 36, "box", 6) +
      text(295, 142, "outbox", "sm b", "start");
    if (st.obv || st.obd)
      g += rect(345, 128, 40, 14, st.obd ? "off" : "bluebox", 3);
  }
  if (st.id) {
    g +=
      (st.idhot ? rect(540, 120, 110, 36, "box", 6) : "") +
      rect(540, 120, 110, 36, st.idhot ? "cmp" : "box", 6) +
      text(550, 142, "처리한 ID", "sm b", "start");
    if (st.idv) g += rect(610, 128, 30, 14, "bluebox", 3);
  }
  if (st.rmShow) {
    g +=
      rect(285, 196, 110, 48, "box", 6) +
      text(340, 214, "읽기 모델", "b") +
      bx(30, 200, 110, 40, "box", "조회");
    for (let i = 0; i < 3; i++)
      g += rect(
        300 + i * 30,
        227,
        22,
        8,
        i < (st.rm ?? 0) ? "bluebox" : "panel",
        2
      );
  }
  if (st.mark) g += text(st.mark[0], st.mark[1], st.mark[2], "b hot");
  return g;
}

const sc = (steps: string[], caption: string, stepMs = 85): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
const go = (p: Pt[], n: number, k: string, base: St) =>
  moveAlong(p, n, (x, y) => draw({ ...base, tok: [[x, y, k]] }));

export const viz: NetViz = {
  title: "사가의 이벤트 유실은 아웃박스가 막고 중복은 멱등성이 견딘다",
  label:
    "코레오그래피 사가가 이벤트로 다음 단계를 촉발하고, 이벤트가 유실되면 멈추며, 아웃박스가 유실을 막고 소비자 멱등성이 중복을 견디며, 서비스 경계를 넘는 조회는 읽기 모델이 맡는 흐름",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const S1 = [
      ...go(
        [
          [140, 62],
          [285, 62],
        ],
        5,
        "act",
        { hl: ["a"] }
      ),
      draw({ hl: ["a", "b"] }),
      ...go(
        [
          [395, 62],
          [540, 62],
        ],
        5,
        "act",
        { hl: ["a", "b"] }
      ),
      draw({ hl: ["a", "b", "c"] }),
    ];
    const S2 = [
      ...go(
        [
          [395, 62],
          [468, 62],
        ],
        5,
        "act",
        { hl: ["a", "b"] }
      ),
      draw({ hl: ["a", "b"], mark: [468, 68, "✕"] }),
      draw({ hl: ["a", "b"], off: ["c"], mark: [468, 68, "✕"] }),
      draw({ hl: ["a", "b"], off: ["c"], mark: [595, 112, "멈춤"] }),
    ];
    const b3: St = { hl: ["a", "b"], ob: true };
    const S3 = [
      ...go(
        [
          [340, 84],
          [340, 126],
        ],
        3,
        "bluebox",
        b3
      ),
      draw({ ...b3, obv: true }),
      draw({ hl: ["a"], off: ["b"], ob: true, obv: true }),
      ...go(
        [
          [395, 138],
          [592, 88],
        ],
        6,
        "bluebox",
        { hl: ["a"], off: ["b"], ob: true, obv: true, rel: true }
      ),
      draw({ hl: ["a", "c"], off: ["b"], ob: true, obd: true, rel: true }),
    ];
    const b4: St = { hl: ["a", "b"], id: true };
    const S4 = [
      ...go(
        [
          [395, 62],
          [540, 62],
        ],
        5,
        "act",
        b4
      ),
      draw({ ...b4, hl: ["a", "b", "c"], idv: true }),
      ...go(
        [
          [395, 62],
          [535, 62],
        ],
        4,
        "act",
        { ...b4, hl: ["a", "b", "c"], idv: true }
      ),
      draw({ ...b4, hl: ["a", "b", "c"], idv: true, idhot: true }),
      draw({ ...b4, hl: ["a", "b", "c"], idv: true, idhot: true }),
    ];
    const b5: St = { rmShow: true };
    const P5: Pt[][] = [
      [
        [85, 84],
        [300, 194],
      ],
      [
        [340, 84],
        [340, 194],
      ],
      [
        [595, 84],
        [380, 194],
      ],
    ];
    const S5 = [
      ...Array.from({ length: 6 }, (_, i) => {
        const t = (i + 1) / 6;
        return draw({
          ...b5,
          tok: P5.map(
            ([a, b]) =>
              [
                a[0] + (b[0] - a[0]) * t,
                a[1] + (b[1] - a[1]) * t,
                "bluebox",
              ] as [number, number, string]
          ),
        });
      }),
      draw({ ...b5, rm: 3 }),
      ...go(
        [
          [140, 214],
          [285, 214],
        ],
        4,
        "bluebox",
        { ...b5, rm: 3 }
      ),
      ...go(
        [
          [285, 232],
          [140, 232],
        ],
        4,
        "row",
        { ...b5, rm: 3 }
      ),
    ];
    return [
      sc(S1, "이벤트가 다음 서비스의 단계를 촉발합니다."),
      sc(S2, "이벤트가 사라지면 사가가 중간에서 멈춥니다."),
      sc(S3, "아웃박스에 남은 이벤트는 릴레이가 내보내 유실되지 않습니다."),
      sc(S4, "소비자가 처리한 ID 로 중복을 걸러냅니다."),
      sc(
        S5,
        "세 서비스의 이벤트가 읽기 모델 하나에 모이고 조회가 거기서 응답합니다."
      ),
    ];
  },
};
