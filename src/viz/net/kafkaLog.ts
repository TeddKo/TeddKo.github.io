import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type Cell = { k: string; cls?: string };
const X0 = 110;
const CW = 44;
const LANES = [86, 146, 206];

export const base: Cell[][] = [
  [{ k: "u1" }, { k: "u1" }, { k: "u3" }],
  [{ k: "u2" }, { k: "u2" }],
  [{ k: "u4" }],
];

const cx = (n: number) => X0 + n * CW + (CW - 4) / 2;

function draw(
  lanes: Cell[][],
  extra: string,
  note: string,
  noteHot = true
): string {
  let g = text(16, 24, "토픽 orders: 파티션 3개", "h", "start");
  lanes.forEach((cells, i) => {
    const y = LANES[i];
    g += text(16, y + 20, "P" + i, "b", "start");
    cells.forEach((c, n) => {
      g += rect(X0 + n * CW, y, CW - 4, 30, c.cls ?? "box", 4);
      g += text(
        cx(n),
        y + 19,
        c.k,
        "mono sm" + (c.cls === "cmp" ? " hot" : "")
      );
      g += text(cx(n), y + 46, n, "sm mut");
    });
  });
  return g + extra + text(340, 268, note, noteHot ? "b hot" : "b");
}

const producer = (label: string, toLane: number, toN: number) =>
  rect(520, 30, 140, 32, "box", 6) +
  text(590, 51, label, "b sm") +
  arrow(590, 64, cx(toN) + 12, LANES[toLane] + 15, "wire hot");

const pointer = (lane: number, n: number, label: string, cls: string) =>
  arrow(cx(n), LANES[lane] - 18, cx(n), LANES[lane] - 2, "wire " + cls) +
  text(cx(n), LANES[lane] - 22, label, "b sm " + cls);

const cp = (cells: Cell[], from: number, to: number, cls: string): Cell[] =>
  cells.map((c, i) => (i >= from && i <= to ? { ...c, cls } : c));

export const viz: NetViz = {
  title: "파티션은 순서가 있는 로그이고, 읽어도 레코드는 남습니다",
  label:
    "토픽의 파티션 3개에 key 해시로 레코드가 붙고, 두 컨슈머가 각자의 offset 으로 읽으며, 보존 정책이 세그먼트를 지우거나 key 별 마지막 값만 남기는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const p0 = base[0];
    const p0b = [...p0, { k: "u1", cls: "cmp" }];
    const grown = [p0b, [...base[1], { k: "u2", cls: "cmp" }], base[2]];
    return [
      {
        svg: draw(base, "", "파티션 하나 = 순서가 있는 로그 하나", false),
        caption:
          "토픽은 파티션으로 나뉘고, 파티션 하나가 순서가 있는 로그 하나입니다. 레코드는 맨 끝에 붙고 0, 1, 2 순으로 증가하는 offset 을 받습니다.",
      },
      {
        svg: draw(
          [p0b, base[1], base[2]],
          producer("프로듀서 key=user-1", 0, 3),
          "key 해시 → P0 의 끝에 offset 3 으로 붙습니다"
        ),
        caption:
          "key 를 주면 해시로 파티션이 정해져, 같은 key 는 늘 같은 파티션으로 갑니다. key 가 없으면 파티션이 알아서 분산됩니다.",
      },
      {
        svg: draw(
          grown,
          producer("프로듀서 key=user-2", 1, 2),
          "순서는 파티션 안에서만 보장되고, 파티션끼리는 순서가 없습니다"
        ),
        caption:
          "user-1 의 이벤트는 P0 안에서 순서대로 쌓이지만, P0 와 P1 사이의 선후는 정해지지 않습니다.",
      },
      {
        svg: draw(
          [cp(p0b, 0, 2, "cmp"), grown[1], grown[2]].map((l, i) =>
            i === 0
              ? l.map((c, n) => (n === 3 ? { k: c.k } : c))
              : l.map(c => ({ k: c.k }))
          ),
          pointer(0, 2, "A: offset 2 까지 읽음", "hot"),
          "읽어도 레코드는 사라지지 않습니다"
        ),
        caption:
          '읽는 쪽은 "나는 offset 2 까지 읽었다" 만 기억합니다. 읽은 레코드는 그대로 남습니다.',
      },
      {
        svg: draw(
          grown.map(l => l.map(c => ({ k: c.k }))),
          pointer(0, 2, "A: offset 2", "hot") +
            pointer(0, 0, "B: 처음부터 다시", "blue"),
          "여러 소비자가 각자의 속도로 읽고, offset 을 되돌려 다시 읽습니다"
        ),
        caption:
          "같은 데이터를 여러 소비자가 각자의 offset 으로 읽고, offset 을 뒤로 돌려 다시 읽을 수도 있습니다.",
      },
      {
        svg: draw(
          [
            cp(p0b, 0, 2, "off").map(c => (c.cls === "cmp" ? { k: c.k } : c)),
            base[1],
            base[2],
          ],
          rect(X0 - 4, LANES[0] - 6, 3 * CW + 4, 42, "soft", 4) +
            text(
              X0 + 3 * CW + 20,
              LANES[0] + 19,
              "← 오래된 세그먼트: 파일 단위 삭제",
              "sm mut",
              "start"
            ),
          "cleanup.policy=delete: retention.ms(기본 7일) 초과분 삭제"
        ),
        caption:
          "파티션은 세그먼트 파일의 연속입니다. 활성 세그먼트가 segment.bytes(기본 1 GiB)에 닿으면 새로 넘어가고, 오래된 세그먼트는 retention.ms(기본 7일)나 retention.bytes(기본 제한 없음)를 넘기면 통째로 지워집니다.",
      },
      {
        svg: draw(
          [
            p0b.map((c, n) => ({ k: c.k, cls: n < 2 ? "off" : "box" })),
            base[1],
            base[2],
          ],
          text(
            X0 + 4 * CW + 16,
            LANES[0] + 19,
            "← key 마다 마지막 값만 남김, offset 은 그대로",
            "sm mut",
            "start"
          ),
          "cleanup.policy=compact: key 별 최신값 보존"
        ),
        caption:
          "compact 는 key 마다 최소한 마지막 값을 남기고, null 값은 삭제 표시(tombstone)입니다. offset 도 순서도 바뀌지 않습니다.",
      },
    ];
  },
};
