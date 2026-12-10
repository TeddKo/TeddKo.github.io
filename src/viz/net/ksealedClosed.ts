import { circle, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, go, hold, sc, type Pt } from "./ksealedKit.ts";

export const SUBTYPES = ["Loading", "Success", "Error"];
const SX = [195, 295, 395];
const SY = 172;
const P: Pt = [295, 84];

type O = {
  reg?: number;
  dot?: Pt;
  ext?: Pt;
  anon?: Pt;
  note?: [string, number, number];
  kid?: Pt;
  checked?: number;
  seen?: number;
  done?: boolean;
};

const draw = (head: string, o: O = {}) => {
  const reg = o.reg ?? 0;
  let g =
    text(16, 24, head, "h", "start") +
    rect(90, 44, 410, 192, "soft", 10) +
    text(102, 62, "같은 패키지·모듈", "sm mut", "start") +
    chip(P[0], P[1], 190, "sealed interface UiState", "cmp", 30);
  for (let i = 0; i < reg; i++)
    g += line(P[0], P[1] + 15, SX[i], SY - 13, "wire faint");
  for (let i = 0; i < reg; i++)
    g += chip(SX[i], SY, 84, SUBTYPES[i], i < (o.checked ?? 0) ? "act" : "cmp");
  g += chip(595, 150, 80, "컴파일러", o.done ? "cmp" : "box");
  if (o.seen !== undefined) g += text(595, 190, o.seen + "개 확인", "b");
  if (o.ext) g += chip(o.ext[0], o.ext[1], 100, "외부 하위 타입");
  if (o.anon) g += chip(o.anon[0], o.anon[1], 84, "익명 객체");
  if (o.note) g += text(o.note[1], o.note[2], o.note[0], "sm hot b");
  if (o.kid) g += chip(o.kid[0], o.kid[1], 84, SUBTYPES[reg]);
  if (o.dot) g += circle(o.dot[0], o.dot[1], 5, "act");
  return g;
};

/** 자식 칩이 아래에서 올라와 자리에 붙으면 그 하위 타입이 목록에 등록된다. */
const register = () => {
  const s: string[] = [];
  const head = "하위 타입 등록";
  for (let i = 0; i < SUBTYPES.length; i++) {
    for (const d of go(
      [
        [SX[i], SY + 44],
        [SX[i], SY],
      ],
      4
    ))
      s.push(draw(head, { reg: i, kid: d }));
    s.push(draw(head, { reg: i + 1 }));
  }
  return [...s, ...hold(draw(head, { reg: 3 }), 2)];
};

/** 칩이 경계(또는 부모)까지 다가갔다가 튕겨 돌아온다. */
const bounce = (
  head: string,
  key: "ext" | "anon",
  from: Pt,
  hit: Pt,
  note: [string, number, number]
) => {
  const at = (p: Pt, n = false) =>
    draw(head, { reg: 3, [key]: p, note: n ? note : undefined });
  return [
    ...hold(at(from), 2),
    ...go([from, hit], 5).map(p => at(p)),
    ...hold(at(hit, true), 2),
    ...go([hit, from], 4).map(p => at(p, true)),
    ...hold(at(from, true), 2),
  ];
};

const scan = () => {
  const s: string[] = [];
  const head = "컴파일러 확인";
  let p: Pt = [150, 138];
  for (let i = 0; i < 3; i++) {
    const t: Pt = [SX[i], 138];
    for (const d of go([p, t], 2))
      s.push(draw(head, { reg: 3, dot: d, checked: i, seen: i }));
    s.push(draw(head, { reg: 3, dot: t, checked: i + 1, seen: i + 1 }));
    p = t;
  }
  for (const d of go([p, [552, 150]], 3))
    s.push(draw(head, { reg: 3, dot: d, checked: 3, seen: 3 }));
  return [
    ...s,
    ...hold(draw(head, { reg: 3, checked: 3, seen: 3, done: true }), 2),
  ];
};

export const viz: NetViz = {
  title: "sealed 는 하위 타입 목록을 컴파일 시점에 닫아 둡니다",
  label:
    "sealed interface UiState 에 같은 패키지·모듈의 하위 타입 셋이 등록되고, 외부 하위 타입과 익명 객체는 막히며, 컴파일러가 하위 타입 전체를 확인하는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      sc(
        "같은 패키지·모듈 안에서 선언한 하위 타입이 UiState 의 목록에 하나씩 등록됩니다.",
        register()
      ),
      sc(
        "모듈 밖에서 만든 하위 타입은 경계에서 막혀 목록에 들어오지 못합니다.",
        bounce(
          "모듈 밖 하위 타입",
          "ext",
          [610, 84],
          [548, 84],
          ["추가 불가", 548, 114]
        )
      ),
      sc(
        "이름 없는 익명 객체도 하위 타입이 될 수 없어 튕겨 나옵니다.",
        bounce(
          "익명 객체",
          "anon",
          [450, 140],
          [436, 98],
          ["이름 필요", 436, 74]
        )
      ),
      sc(
        "목록이 닫혀 있어 컴파일러는 가능한 하위 타입 셋을 전부 확인할 수 있습니다.",
        scan()
      ),
    ];
  },
};
