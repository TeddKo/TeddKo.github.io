import { circle, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, go, hold, sc, type Pt } from "./ksealedKit.ts";

const PX = [10, 345];
const PW = 325;
const PY = 28;
const PH = 210;
const ROW_Y = [92, 138, 184];
const NAMES = ["Success", "Error", "Loading"];
const LAMP_Y = 262;

type PO = { rows: number; inst: number[]; fill?: boolean[] };

const panel = (p: number, o: PO) => {
  const px = PX[p];
  let g =
    rect(px, PY, PW, PH, "panel", 8) +
    text(px + PW / 2, PY + 22, p ? "sealed 하위 타입" : "enum 상수", "h");
  for (let r = 0; r < o.rows; r++) {
    const y = ROW_Y[r];
    g += chip(px + 55, y, 90, NAMES[r]);
    if (p === 0) {
      g += rect(px + 172, y - 12, 34, 24, "box", 4);
      g += rect(px + 212, y - 12, 34, 24, "box", 4);
    } else if (r < 2) {
      const filled = o.fill?.[r];
      g += rect(px + 172, y - 14, 90, 28, filled ? "cmp" : "off", 6);
      if (filled)
        g += chip(px + 217, y, 54, r ? "메시지" : "목록", "bluebox", 22);
    }
    for (let k = 0; k < o.inst[r]; k++)
      g += circle(px + 124 + k * 24, y, 7, "act");
  }
  return g;
};

const draw = (head: string, a: PO, b: PO, extra = "", lamp = 0) => {
  let g = text(16, 16, head, "h", "start") + panel(0, a) + panel(1, b);
  if (lamp)
    for (const px of PX)
      g += chip(
        px + PW / 2,
        LAMP_Y,
        170,
        "when 완전성 검사",
        lamp > 1 ? "cmp" : "box"
      );
  return g + extra;
};

const dot = (p: Pt) => circle(p[0], p[1], 7, "act");
const note = (x: number, y: number, s: string) => text(x, y, s, "sm hot b");

const intro = () => {
  const s: string[] = [];
  const head = "enum 과 sealed";
  for (let r = 0; r < 3; r++) {
    const i0 = [0, 0, 0].map((_, k) => (k < r ? 1 : 0));
    const i1 = [0, 0, 0].map((_, k) => (k < r + 1 ? 1 : 0));
    s.push(draw(head, { rows: r + 1, inst: i0 }, { rows: r + 1, inst: i0 }));
    s.push(draw(head, { rows: r + 1, inst: i1 }, { rows: r + 1, inst: i1 }));
  }
  const all: PO = { rows: 3, inst: [1, 1, 1] };
  const sweep = go(
    [
      [0, ROW_Y[0]],
      [0, ROW_Y[2]],
    ],
    6
  ).map(p =>
    draw(head, all, all, dot([PX[0] + 300, p[1]]) + dot([PX[1] + 300, p[1]]), 1)
  );
  return [...s, ...sweep, ...hold(draw(head, all, all, "", 2), 3)];
};

const base = (extra = "", fillB = false, instB = [1, 1, 1]) =>
  draw(
    "인스턴스와 프로퍼티",
    { rows: 3, inst: [1, 1, 1] },
    { rows: 3, inst: instB, fill: [fillB, fillB] },
    extra,
    2
  );

const enumSpawn = () => {
  const y = ROW_Y[0];
  const from: Pt = [PX[0] + 300, y + 23];
  const hit: Pt = [PX[0] + 124 + 16, y + 14];
  const at = (p?: Pt, n = false) =>
    base(
      (p ? circle(p[0], p[1], 7, "off") : "") +
        (n ? text(PX[0] + 256, y + 4, "하나뿐", "sm hot b", "start") : "")
    );
  return [
    ...hold(at(from), 2),
    ...go([from, hit], 6).map(p => at(p)),
    ...hold(at(hit, true), 2),
    ...go([hit, from], 5).map(p => at(p, true)),
    ...hold(at(undefined, true), 3),
  ];
};

const sealedSpawn = () => {
  const x = PX[1] + 148;
  const y = ROW_Y[0];
  return [
    ...hold(base(dot([x, y - 36])), 2),
    ...go(
      [
        [x, y - 36],
        [x, y],
      ],
      6
    ).map(p => base(dot(p))),
    ...hold(base(note(PX[1] + 136, y + 30, "여러 개"), false, [2, 1, 1]), 3),
  ];
};

const payload = () => {
  const s: string[] = [];
  const a = go(
    [
      [PX[0] + 290, 0],
      [PX[0] + 272, 0],
    ],
    2
  ).map(p => p[0]);
  const b = go(
    [
      [PX[1] + 290, 0],
      [PX[1] + 217, 0],
    ],
    6
  ).map(p => p[0]);
  const chips = (xa: number, xb: number) =>
    [0, 1]
      .map(r => chip(xa, ROW_Y[r], 54, r ? "메시지" : "목록", "bluebox", 22))
      .join("") +
    [0, 1]
      .map(r => chip(xb, ROW_Y[r], 54, r ? "메시지" : "목록", "bluebox", 22))
      .join("");
  const start = PX[0] + 290;
  s.push(base(chips(start, PX[1] + 290)));
  for (let t = 0; t < 6; t++)
    s.push(
      base(
        chips(a[Math.min(t, 1)], b[t]) +
          (t > 1 ? note(PX[0] + PW / 2, 226, "칸 구성 고정") : "")
      )
    );
  for (let t = 1; t <= 3; t++)
    s.push(
      base(
        chips(PX[0] + 272 + (18 * t) / 3, 9999) +
          note(PX[0] + PW / 2, 226, "칸 구성 고정"),
        true
      )
    );
  return [...s, ...hold(s[s.length - 1], 2)];
};

export const viz: NetViz = {
  title: "enum 은 상수마다 하나, sealed 는 경우마다 다른 데이터",
  label:
    "enum 상수는 인스턴스가 하나뿐이고 같은 프로퍼티 구성인 반면 sealed 하위 타입은 인스턴스가 여러 개이고 서로 다른 프로퍼티를 담는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      sc("둘 다 when 완전성 검사를 받는 닫힌 선택지입니다.", intro()),
      sc(
        "enum 상수는 인스턴스가 하나뿐이어서 같은 상수를 또 만들 수 없습니다.",
        enumSpawn()
      ),
      sc(
        "sealed 하위 타입은 Success 인스턴스를 여러 개 만들 수 있습니다.",
        sealedSpawn()
      ),
      sc(
        "목록과 메시지는 enum 상수에 담기지 않고 sealed 하위 타입에는 담깁니다.",
        payload()
      ),
    ];
  },
};
