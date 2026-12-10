import { moveAlong, rect, text, type NetViz } from "./svg.ts";
import {
  box,
  chipAt,
  hold,
  leg,
  scene,
  type Chip,
  type Pt,
} from "./dnullKit.ts";

const SLOT: Pt = [340, 105];
const READER: Pt = [80, 105];
const WRITER: Pt = [600, 105];
const CONFIG: Chip = ["Config"];

type F = {
  slot?: Chip;
  name?: string;
  tag: string;
  when: string;
  mv?: [number, number, Chip];
  hot?: boolean;
  init?: "idle" | "on";
};

const frame = (f: F) =>
  text(SLOT[0], 62, f.name ?? "config", "b") +
  text(SLOT[0], 150, f.tag, "sm mut") +
  text(640, 20, f.when, "sm mut", "end") +
  box(READER[0], READER[1], 70, 34, "읽기") +
  box(WRITER[0], WRITER[1], 70, 34, "대입") +
  rect(SLOT[0] - 62, SLOT[1] - 22, 124, 44, f.slot ? "panel" : "off", 6) +
  (f.init
    ? box(SLOT[0], 195, 110, 30, "초기화식", f.init === "on" ? "cmp" : "soft")
    : "") +
  (f.slot ? chipAt(SLOT[0], SLOT[1], f.slot) : "") +
  (f.hot ? text(SLOT[0], 78, "X", "h mut") : "") +
  (f.mv ? chipAt(f.mv[0], f.mv[1], f.mv[2]) : "");

const req = (f: Omit<F, "mv">, to: Pt = [SLOT[0] - 80, SLOT[1]], n = 3) =>
  leg([READER[0] + 52, READER[1]], to, n, (x, y) =>
    frame({ ...f, mv: [x, y, ["읽기", "act"]] })
  );

export const viz: NetViz = {
  title: "late 변수의 초기화와 required 매개변수",
  label:
    "late 변수를 초기화 전에 읽거나 두 번 대입하면 예외가 나고, required 를 빠뜨리면 컴파일 오류가 나는 흐름",
  W: 680,
  H: 225,
  scenes() {
    const a = { tag: "late", when: "런타임" };
    const s1 = [
      ...req({ ...a }),
      ...hold(
        2,
        frame({ ...a, hot: true, mv: [SLOT[0] - 80, SLOT[1], ["읽기", "act"]] })
      ),
      ...leg([WRITER[0] - 56, WRITER[1]], SLOT, 3, (x, y) =>
        frame({ ...a, mv: [x, y, CONFIG] })
      ),
      ...req({ ...a, slot: CONFIG }),
      ...leg(SLOT, [READER[0] + 72, READER[1]], 3, (x, y) =>
        frame({ ...a, slot: CONFIG, mv: [x, y, CONFIG] })
      ),
    ];

    const b = { tag: "late final", when: "런타임" };
    const NEWV: Chip = ["새 값", "act"];
    const s2 = [
      frame(b),
      ...leg([WRITER[0] - 56, WRITER[1]], SLOT, 4, (x, y) =>
        frame({ ...b, mv: [x, y, CONFIG] })
      ),
      frame({ ...b, slot: CONFIG }),
      ...leg([WRITER[0] - 56, WRITER[1]], [SLOT[0] + 90, SLOT[1]], 3, (x, y) =>
        frame({ ...b, slot: CONFIG, mv: [x, y, NEWV] })
      ),
      ...hold(
        2,
        frame({
          ...b,
          slot: CONFIG,
          hot: true,
          mv: [SLOT[0] + 90, SLOT[1], NEWV],
        })
      ),
      ...leg([SLOT[0] + 90, SLOT[1]], [WRITER[0] - 56, WRITER[1]], 3, (x, y) =>
        frame({ ...b, slot: CONFIG, mv: [x, y, NEWV] })
      ),
    ];

    const c = { tag: "late final", name: "token", when: "런타임" };
    const s3 = [
      ...hold(2, frame({ ...c, init: "idle" })),
      ...req({ ...c, init: "idle" }),
      frame({ ...c, init: "on" }),
      ...moveAlong([[270, 182], [270, 126], SLOT], 4, (x, y) =>
        frame({ ...c, init: "on", mv: [x, y, ["token", "act"]] })
      ),
      ...leg(SLOT, [READER[0] + 72, READER[1]], 3, (x, y) =>
        frame({
          ...c,
          init: "on",
          slot: ["token", "act"],
          mv: [x, y, ["token", "act"]],
        })
      ),
    ];

    const CALL: Pt = [80, 115];
    const CT: Pt = [440, 115];
    const CH = CT[0] - 6;
    const P1: Pt = [440, 88];
    const P2: Pt = [440, 142];
    const ctor = (o: {
      when: string;
      id?: Chip;
      nick?: Chip;
      hotId?: boolean;
      mv?: [number, number, Chip];
    }) =>
      text(640, 20, o.when, "sm mut", "end") +
      box(CALL[0], CALL[1], 70, 34, "호출") +
      rect(CT[0] - 115, 52, 230, 126, "panel", 8) +
      text(CT[0], 46, "User", "b") +
      rect(P1[0] - 105, P1[1] - 14, 210, 28, o.hotId ? "off" : "box", 6) +
      text(P1[0] - 98, P1[1] + 4, "required", "sm hot b", "start") +
      text(P1[0] + 98, P1[1] + 4, "id", "b", "end") +
      rect(P2[0] - 105, P2[1] - 14, 210, 28, "box", 6) +
      text(P2[0] - 98, P2[1] + 4, "String?", "sm mut", "start") +
      text(P2[0] + 98, P2[1] + 4, "nickname", "b", "end") +
      (o.id ? chipAt(CH, P1[1], o.id) : "") +
      (o.nick ? chipAt(CH, P2[1], o.nick) : "") +
      (o.hotId ? text(CT[0], 196, "X", "h mut") : "") +
      (o.mv ? chipAt(o.mv[0], o.mv[1], o.mv[2]) : "");
    const k = { when: "컴파일 시점" };
    const TED: Chip = ["ted", "act"];
    const U1: Chip = ["u1", "act"];
    const s4 = [
      ctor(k),
      ...moveAlong(
        [
          [CALL[0] + 38, 115],
          [400, 115],
          [CH, P2[1]],
        ],
        5,
        (x, y) => ctor({ ...k, mv: [x, y, TED] })
      ),
      ...hold(4, ctor({ ...k, nick: TED, hotId: true })),
    ];
    const s5 = [
      ctor(k),
      ...moveAlong(
        [
          [CALL[0] + 38, 115],
          [400, 115],
          [CH, P1[1]],
        ],
        5,
        (x, y) => ctor({ ...k, mv: [x, y, U1] })
      ),
      ...leg([410, P2[1]], [CH, P2[1]], 3, (x, y) =>
        ctor({ ...k, id: U1, mv: [x, y, [null]] })
      ),
      ...hold(2, ctor({ ...k, id: U1, nick: [null] })),
    ];

    return [
      scene(
        s1,
        "읽기가 빈 슬롯에 닿으면 예외가 나고, 대입한 뒤에는 값이 돌아옵니다.",
        100
      ),
      scene(s2, "두 번째 대입은 이미 찬 슬롯에서 튕겨 나갑니다.", 100),
      scene(s3, "처음 읽는 순간 초기화식이 값을 만들어 슬롯을 채웁니다.", 100),
      scene(s4, "required 를 빠뜨린 호출은 컴파일 단계에서 막힙니다.", 100),
      scene(s5, "nullable 매개변수는 생략하면 null 이 들어갑니다.", 100),
    ];
  },
};
