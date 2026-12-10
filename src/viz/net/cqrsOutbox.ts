import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
type St = {
  tall?: boolean;
  order?: string;
  ob?: string;
  bro?: string[];
  relay?: string;
  svc?: string;
  cons?: boolean;
  idv?: boolean;
  tok?: [number, number, string][];
  mark?: [number, number, string?];
  idhot?: boolean;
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
  let g = "";
  if (!st.tall) g += arrow(116, 112, 568, 112);
  g += arrow(116, 90, 194, 58);
  if (st.tall) g += arrow(116, 106, 194, 114);
  if (st.relay) g += arrow(380, 114, 418, 104) + arrow(510, 100, 568, 100);
  if (st.cons) g += arrow(620, 180, 620, 198) + arrow(568, 220, 532, 220);
  st.tok?.forEach(([x, y, c]) => (g += circle(x, y, 6, c)));
  g +=
    rect(180, 10, 200, st.tall ? 160 : 90, "panel", 8) +
    text(280, 28, "데이터베이스", "sm mut");
  g +=
    rect(196, 40, 168, 36, "box", 6) + text(206, 63, "주문", "sm b", "start");
  if (st.order) g += rect(300, 48, 56, 20, st.order, 4);
  if (st.tall) {
    g +=
      rect(196, 94, 168, 40, "box", 6) +
      text(206, 118, "outbox", "sm b", "start");
    if (st.ob) g += rect(300, 104, 56, 20, st.ob, 4);
    g += text(280, 156, "같은 트랜잭션", "sm hot");
  }
  g += bx(16, 78, 100, 44, st.svc ?? "box", "서비스");
  if (st.relay) g += bx(420, 78, 90, 44, st.relay, "릴레이");
  g += bx(570, 78, 100, 44, "box", "브로커");
  st.bro?.forEach((c, i) => {
    if (c)
      g +=
        rect(580, 130 + i * 24, 80, 20, c, 4) +
        text(
          620,
          144 + i * 24,
          "id=1",
          "sm mono b" + (c === "off" ? "" : " inv")
        );
  });
  if (st.cons) {
    g +=
      bx(570, 200, 100, 40, "box", "소비자") +
      (st.idhot ? rect(400, 200, 130, 40, "box", 6) : "") +
      rect(400, 200, 130, 40, st.idhot ? "cmp" : "box", 6) +
      text(410, 224, "처리한 ID", "sm b", "start");
    if (st.idv)
      g +=
        rect(490, 208, 30, 24, "bluebox", 4) + text(505, 224, "1", "sm b inv");
  }
  if (st.mark) g += text(st.mark[0], st.mark[1], st.mark[2] ?? "✕", "b hot");
  return g;
}

const sc = (steps: string[], caption: string, stepMs = 75): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
const go = (
  p: Pt[],
  n: number,
  c: string,
  base: St,
  then?: (x: number, y: number) => Partial<St>
) =>
  moveAlong(p, n, (x, y) =>
    draw({ ...base, tok: [[x, y, c]], ...then?.(x, y) })
  );

export const viz: NetViz = {
  title:
    "트랜잭셔널 아웃박스: 메시지를 데이터와 같은 트랜잭션에 저장하고 릴레이가 발행한다",
  label:
    "이중 쓰기에서 롤백돼도 이미 나간 메시지가 남거나 유실되는 문제와 아웃박스 테이블과 릴레이로 발행하고 소비자가 처리한 메시지 ID 로 중복을 걸러내는 과정",
  W: 680,
  H: 254,
  scenes(): Scene[] {
    const B = ["bluebox"];
    const S1 = [
      ...go(
        [
          [116, 90],
          [194, 58],
        ],
        3,
        "act",
        {}
      ),
      draw({ order: "act" }),
      ...go(
        [
          [116, 112],
          [568, 112],
        ],
        6,
        "bluebox",
        { order: "act" }
      ),
      draw({ order: "act", bro: B }),
      draw({ order: "off", bro: B, mark: [280, 94, "롤백"] }),
      draw({ bro: B, mark: [280, 94, "롤백"] }),
    ];
    const S2 = [
      ...go(
        [
          [116, 90],
          [194, 58],
        ],
        3,
        "act",
        {}
      ),
      draw({ order: "act", tok: [[128, 112, "bluebox"]] }),
      draw({ order: "act", svc: "off", tok: [[128, 112, "bluebox"]] }),
      draw({
        order: "act",
        svc: "off",
        tok: [[128, 112, "off"]],
        mark: [66, 142, "✕ 유실"],
      }),
      draw({
        order: "act",
        svc: "off",
        tok: [[128, 112, "off"]],
        mark: [66, 142, "✕ 유실"],
      }),
    ];
    const S3 = [
      ...[1, 2, 3, 4].map(i => {
        const t = i / 4;
        return draw({
          tall: true,
          tok: [
            [lerp(116, 194, t), lerp(90, 58, t), "act"],
            [lerp(116, 194, t), lerp(106, 114, t), "bluebox"],
          ],
        });
      }),
      draw({ tall: true, order: "act", ob: "bluebox" }),
    ];
    const P4: Pt[] = [
      [340, 114],
      [418, 104],
      [512, 100],
      [568, 100],
    ];
    const S4 = [
      ...go(P4, 8, "bluebox", {
        tall: true,
        order: "act",
        ob: "bluebox",
        relay: "cmp",
      }),
      draw({ tall: true, order: "act", ob: "bluebox", relay: "cmp", bro: B }),
      draw({ tall: true, order: "act", ob: "off", relay: "box", bro: B }),
    ];
    const base5: St = { tall: true, order: "act", ob: "bluebox" };
    const S5 = [
      ...go(P4, 5, "bluebox", { ...base5, relay: "cmp" }),
      draw({ ...base5, relay: "cmp", bro: B }),
      draw({ ...base5, relay: "off", bro: B, mark: [465, 66] }),
      ...go(P4, 5, "act", { ...base5, relay: "cmp", bro: B }),
      draw({ ...base5, ob: "off", relay: "box", bro: ["bluebox", "act"] }),
    ];
    const c6: St = {
      tall: true,
      order: "act",
      ob: "off",
      relay: "box",
      cons: true,
    };
    const S6 = [
      ...moveAlong(
        [
          [620, 140],
          [620, 198],
        ],
        3,
        (x, y) => draw({ ...c6, bro: ["", "act"], tok: [[x, y, "bluebox"]] })
      ),
      draw({ ...c6, bro: ["", "act"], idv: true }),
      ...moveAlong(
        [
          [620, 164],
          [620, 208],
        ],
        4,
        (x, y) => draw({ ...c6, idv: true, tok: [[x, y, "act"]] })
      ),
      draw({ ...c6, idv: true, idhot: true }),
      draw({ ...c6, idv: true, idhot: true }),
    ];
    return [
      sc(S1, "트랜잭션 안에서 보내면 롤백돼도 메시지는 나갑니다."),
      sc(S2, "커밋 뒤에 보내려다 서비스가 죽으면 메시지가 사라집니다."),
      sc(S3, "주문 행과 outbox 행이 함께 들어갑니다."),
      sc(S4, "릴레이가 outbox 행을 꺼내 브로커에 올립니다."),
      sc(
        S5,
        "발행 직후 기록 전에 릴레이가 죽으면 같은 메시지가 다시 나갑니다."
      ),
      sc(S6, "두 번째 id=1 은 처리한 ID 에 있어 건너뜁니다."),
    ];
  },
};
