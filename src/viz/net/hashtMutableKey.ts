import {
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, legend } from "./hashtCommon.ts";

const CAP = 16;
/** 정수 id 의 HashMap 버킷 번호. 상위 비트를 섞은 뒤 (용량 - 1) 과 AND 한다. */
export const slotOf = (id: number) => (id ^ (id >>> 16)) & (CAP - 1);
export const ID_A = 1;
export const ID_B = 2;
const SX = (i: number) => 32 + i * 36;
const SC = (i: number) => SX(i) + 16;
const SY = 196;
const OY = 44;
const OH = 44;
const A = { x: 40, w: 100 };
const B = { x: 470, w: 100 };
export const FROM = slotOf(ID_A);
export const TO = slotOf(ID_B);
const CHW = 60;
const BAND = SY - 52;
const DROP = SY - 24;
const REST = { x: A.x + A.w - 44, y: OY + OH + 4 };
const bx = B.x + B.w / 2 - 30;

type Hc = { x: number; y: number; label: number; from?: "A" | "B" };
type St = {
  head: string;
  id: number;
  entry: boolean;
  fresh?: boolean;
  chips?: Hc[];
  ring?: number;
  note?: { x: number; y: number; label: string; hot?: boolean };
  size?: boolean;
  glow?: boolean;
};

function draw(st: St): string {
  let g = text(310, 16, st.head, "b");
  g += text(A.x + A.w / 2, OY - 8, "키 객체", "sm mut");
  if (st.entry)
    g +=
      line(SC(FROM), SY, A.x + A.w / 2 - 6, OY + OH, "wire dash") +
      text(SC(FROM) - 6, 124, "같은 객체 참조", "sm mut", "end");
  g += rect(A.x, OY, A.w, OH, st.glow ? "cmp" : "box", 6);
  g += text(
    A.x + A.w / 2,
    OY + 28,
    "id " + st.id,
    st.id !== ID_A ? "b hot" : "b"
  );
  if (st.fresh) {
    g += text(B.x + B.w / 2, OY - 8, "새 키 객체", "sm mut");
    g +=
      rect(B.x, OY, B.w, OH, "box", 6) +
      text(B.x + B.w / 2, OY + 28, "id " + ID_A, "b");
  }
  for (let i = 0; i < CAP; i++) {
    const cls =
      i === st.ring ? "cmp" : i === FROM && st.entry ? "bluebox" : "box";
    g += rect(SX(i), SY, 32, 36, cls, 4);
    if (i === FROM && st.entry)
      g += text(SC(i), SY + 23, "값", cls === "bluebox" ? "b inv" : "b");
    g += text(SC(i), SY + 54, i, "sm mut");
  }
  if (st.note)
    g += text(st.note.x, st.note.y, st.note.label, st.note.hot ? "b hot" : "b");
  if (st.size) g += text(560, SY + 82, "size 1", "b");
  for (const c of st.chips ?? []) {
    if (c.from) {
      const ox = c.from === "A" ? A.x + A.w - 14 : B.x + 14;
      g += line(ox, OY + OH, c.x + CHW / 2, c.y, "wire faint");
    }
  }
  for (const c of st.chips ?? [])
    g += chip(c.x, c.y, "해시 " + c.label, "act", CHW);
  return (
    g +
    legend(20, 276, [
      ["bluebox", "저장된 엔트리"],
      ["act", "키의 해시 칸"],
      ["cmp", "확인 중"],
    ])
  );
}

const base = { id: ID_A, entry: true };
const hop = (
  from: Hc["from"],
  x: number,
  slot: number,
  n: number,
  st: Partial<St>,
  id: number,
  entry = true
) =>
  moveAlong(
    [
      [x, OY + OH + 4],
      [SC(slot) - CHW / 2, BAND],
      [SC(slot) - CHW / 2, DROP],
    ],
    n,
    (cx, cy) =>
      draw({
        head: "",
        ...st,
        id,
        entry,
        chips: [{ x: cx, y: cy, label: slot, from }],
      })
  );

export const viz: NetViz = {
  title: "var 키를 바꾸면 저장한 값을 못 찾는 모습",
  label:
    "해시 테이블에 var 키를 넣고 id 를 바꾸면 옛 버킷에 엔트리가 남아 새 id 로도 옛 id 로도 조회되지 않는 과정",
  W: 620,
  H: 292,
  scenes(): Scene[] {
    const mk = (steps: string[], caption: string, stepMs = 110): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });
    const s1 = [
      ...hop("A", REST.x, FROM, 8, { head: "put" }, ID_A, false),
      draw({ head: "put", id: ID_A, entry: true, ring: FROM }),
      draw({ head: "put", ...base }),
    ];
    const rest = { x: SC(FROM) - CHW / 2, y: BAND };
    const s2 = [
      ...Array.from({ length: 2 }, () =>
        draw({
          head: "키 객체의 id 변경",
          ...base,
          chips: [{ ...rest, label: FROM, from: "A" }],
        })
      ),
      ...tween(8, t =>
        draw({
          head: "키 객체의 id 변경",
          id: t < 0.5 ? ID_A : ID_B,
          entry: true,
          glow: t < 1,
          chips: [
            {
              x: rest.x + (SC(TO) - SC(FROM)) * t,
              y: BAND,
              label: t < 0.5 ? FROM : TO,
              from: "A",
            },
          ],
        })
      ),
    ];
    const dead = { head: "id " + ID_B + " 로 조회", id: ID_B, entry: true };
    const s3 = [
      ...moveAlong(
        [
          [SC(TO) - CHW / 2, BAND],
          [SC(TO) - CHW / 2, DROP],
        ],
        4,
        (x, y) => draw({ ...dead, chips: [{ x, y, label: TO, from: "A" }] })
      ),
      draw({
        ...dead,
        ring: TO,
        note: { x: SC(TO), y: SY - 12, label: "없음", hot: true },
      }),
    ];
    const miss = {
      head: "새 객체 id " + ID_A + " 로 조회",
      id: ID_B,
      entry: true,
      fresh: true,
    };
    const s4 = [
      ...hop("B", bx, FROM, 8, miss, ID_B),
      draw({
        ...miss,
        ring: FROM,
        note: {
          x: SC(FROM) + 90,
          y: SY - 12,
          label: "저장된 키 " + ID_B + " ≠ " + ID_A,
          hot: true,
        },
      }),
    ];
    const fin = {
      head: "엔트리는 그대로",
      id: ID_B,
      entry: true,
      fresh: true,
      size: true,
    };
    const bounce = (to: number, fromX: number, n: number) =>
      moveAlong(
        [
          [fromX, OY + OH + 4],
          [SC(to) - CHW / 2, BAND],
          [SC(to) - CHW / 2, DROP - 16],
          [fromX, OY + OH + 4],
        ],
        n,
        (x, y) => ({ x, y })
      );
    const pa = bounce(TO, REST.x, 10);
    const pb = bounce(FROM, bx, 10);
    const s5 = [
      ...pa.map(c => draw({ ...fin, chips: [{ ...c, label: TO, from: "A" }] })),
      ...pb.map(c =>
        draw({ ...fin, chips: [{ ...c, label: FROM, from: "B" }] })
      ),
      draw({ ...fin }),
    ];
    return [
      mk(s1, "키 객체가 id 1 의 버킷으로 들어가 엔트리가 됩니다."),
      mk(s2, "엔트리가 같은 키 객체를 가리킨 채 객체의 id 가 2 로 바뀝니다."),
      mk(s3, "바뀐 id 2 로 계산한 2번 버킷은 비어 있어 null 입니다."),
      mk(s4, "1번 버킷에는 닿지만 저장된 키가 이미 id 2 라서 null 입니다."),
      mk(s5, "엔트리는 size 1 로 남습니다."),
    ];
  },
};
