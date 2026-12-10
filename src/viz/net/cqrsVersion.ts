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
type Tok = [number, number, string];
type St = {
  n: number;
  a: string;
  b: string;
  ac?: string;
  bc?: string;
  hot?: number;
  note?: string;
  tok?: Tok[];
};

const SX = (i: number) => 330 + i * 60;
const A: Pt = [136, 48];
const B: Pt = [136, 192];
const slotPt = (n: number): Pt => [SX(n) + 25, 118];

function draw(st: St): string {
  let g =
    text(330, 84, "이벤트 스트림", "b", "start") +
    text(630, 84, "버전 " + st.n, "b hot", "end");
  g += arrow(A[0], A[1], 320, 100) + arrow(B[0], B[1], 320, 136);
  g += arrow(320, 112, 138, 62) + arrow(320, 150, 138, 182);
  for (let i = 0; i < 5; i++) {
    const on = i < st.n;
    const hot = st.hot === i;
    g +=
      (hot ? rect(SX(i), 96, 50, 44, "box", 6) : "") +
      rect(SX(i), 96, 50, 44, on ? (hot ? "cmp" : "box") : "panel", 6);
    if (on)
      g += text(SX(i) + 25, 123, "e" + (i + 1), "b" + (hot ? " hot" : ""));
  }
  const req = (y: number, name: string, sub: string, c: string) =>
    (c === "cmp" ? rect(16, y, 120, 56, "box", 6) : "") +
    rect(16, y, 120, 56, c, 6) +
    text(76, y + 22, name, "b") +
    text(76, y + 42, sub, "sm mono");
  g +=
    req(20, "요청 A", st.a, st.ac ?? "box") +
    req(164, "요청 B", st.b, st.bc ?? "box");
  if (st.note) g += text(480, 190, st.note, "b hot");
  st.tok?.forEach(([x, y, c]) => {
    g += circle(x, y, 7, c);
  });
  return g;
}

const sc = (steps: string[], caption: string, stepMs = 130): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export const viz: NetViz = {
  title: "expectedVersion 으로 동시에 쓰는 요청 중 하나만 성공시킨다",
  label:
    "같은 이벤트 스트림에 두 요청이 같은 버전을 읽고 쓰면 먼저 쓴 요청만 성공하고 늦은 요청은 다시 읽어 재시도하는 낙관적 동시성 제어",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const S1 = [
      ...moveAlong([slotPt(2), [320, 112], [138, 62]], 5, (x, y) =>
        draw({ n: 3, a: "", b: "", tok: [[x, y, "bluebox"]] })
      ),
      ...moveAlong([slotPt(2), [320, 150], [138, 182]], 5, (x, y) =>
        draw({ n: 3, a: "읽음 3", b: "", tok: [[x, y, "bluebox"]] })
      ),
      draw({ n: 3, a: "읽음 3", b: "읽음 3" }),
    ];
    const S2 = [
      ...moveAlong([A, [320, 100], slotPt(3)], 6, (x, y) =>
        draw({
          n: 3,
          a: "expectedVersion 3",
          b: "읽음 3",
          ac: "cmp",
          tok: [[x, y, "act"]],
        })
      ),
      draw({
        n: 4,
        a: "성공",
        b: "읽음 3",
        ac: "cmp",
        hot: 3,
        note: "기대 3 = 현재 3",
      }),
    ];
    const UP: Pt[] = [B, [320, 136], [332, 154], [535, 154], [535, 142]];
    const note3 = "기대 3 ≠ 현재 4";
    const S3 = [
      ...moveAlong(UP, 8, (x, y) =>
        draw({
          n: 4,
          a: "성공",
          b: "expectedVersion 3",
          bc: "cmp",
          tok: [[x, y, "act"]],
        })
      ),
      draw({
        n: 4,
        a: "성공",
        b: "expectedVersion 3",
        bc: "cmp",
        hot: 3,
        note: note3,
        tok: [[535, 142, "act"]],
      }),
      ...moveAlong([...UP].reverse(), 6, (x, y) =>
        draw({
          n: 4,
          a: "성공",
          b: "실패",
          bc: "off",
          hot: 3,
          note: note3,
          tok: [[x, y, "act"]],
        })
      ),
      draw({ n: 4, a: "성공", b: "실패", bc: "off", note: note3 }),
    ];
    const S4 = [
      ...moveAlong([slotPt(3), [320, 150], [138, 182]], 5, (x, y) =>
        draw({ n: 4, a: "성공", b: "", tok: [[x, y, "bluebox"]] })
      ),
      draw({ n: 4, a: "성공", b: "읽음 4" }),
    ];
    const S5 = [
      ...moveAlong([B, [320, 136], slotPt(4)], 6, (x, y) =>
        draw({
          n: 4,
          a: "성공",
          b: "expectedVersion 4",
          bc: "cmp",
          tok: [[x, y, "act"]],
        })
      ),
      draw({
        n: 5,
        a: "성공",
        b: "성공",
        bc: "cmp",
        hot: 4,
        note: "기대 4 = 현재 4",
      }),
    ];
    return [
      sc(S1, "두 요청이 같은 스트림에서 버전 3 을 읽습니다."),
      sc(S2, "먼저 온 A 는 기대 버전이 현재와 같아 성공합니다."),
      sc(S3, "늦은 B 는 버전이 어긋나 튕겨 나옵니다."),
      sc(S4, "B 는 스트림을 다시 읽어 버전 4 를 얻습니다."),
      sc(S5, "기대 버전 4 로 다시 쓰면 성공합니다."),
    ];
  },
};
