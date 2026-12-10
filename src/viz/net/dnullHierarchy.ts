import { line, text, lerp, tween, type NetViz } from "./svg.ts";
import { box, nul, pill, hold, leg, scene, type Pt } from "./dnullKit.ts";

type K = "objq" | "obj" | "str" | "int" | "lst" | "nul" | "sq" | "nev";
const LABEL: Record<K, string> = {
  objq: "Object?",
  obj: "Object",
  str: "String",
  int: "int",
  lst: "List",
  nul: "Null",
  sq: "String?",
  nev: "Never",
};
type Pos = Partial<Record<K, Pt>>;
type Edge = [K, K, string?];

const OLD: Pos = {
  obj: [340, 40],
  str: [210, 120],
  int: [340, 120],
  lst: [470, 120],
  nul: [340, 215],
};
const NEW: Pos = {
  objq: [340, 36],
  obj: [200, 100],
  nul: [480, 100],
  str: [110, 175],
  int: [220, 175],
  lst: [330, 175],
};
const NEV: Pt = [340, 244];

/** 어떤 타입 이름이 null 을 받을 수 있는지. */
export const acceptsNull = (t: string) =>
  ["Object?", "Null", "String?"].includes(t);

const frame = (
  pos: Pos,
  edges: Edge[],
  hl: Partial<Record<K, string>> = {},
  extra = ""
) => {
  let g = "";
  for (const [c, p, cls = "wire"] of edges) {
    const a = pos[c]!;
    const b = pos[p]!;
    g += line(a[0], a[1] - 14, b[0], b[1] + 14, cls);
  }
  for (const k of Object.keys(pos) as K[])
    g += box(pos[k]![0], pos[k]![1], 84, 28, LABEL[k], hl[k] ?? "box");
  return (
    g + text(14, 262, "아래 → 위: 하위 → 상위 타입", "sm mut", "start") + extra
  );
};

const OLD_EDGES: Edge[] = [
  ["str", "obj"],
  ["int", "obj"],
  ["lst", "obj"],
  ["nul", "str", "wire faint dash"],
  ["nul", "int", "wire faint dash"],
  ["nul", "lst", "wire faint dash"],
];
const NEW_EDGES: Edge[] = [
  ["str", "obj"],
  ["int", "obj"],
  ["lst", "obj"],
  ["obj", "objq"],
  ["nul", "objq"],
];

export const viz: NetViz = {
  title: "Dart 3 의 타입 계층에서 null 이 들어가는 자리",
  label:
    "Null 이 모든 타입의 하위에서 빠지고 Object? 가 최상위가 되는 타입 계층 변화",
  W: 680,
  H: 268,
  scenes() {
    const s1: string[] = [];
    const hl: Partial<Record<K, string>> = {};
    for (const t of ["str", "int", "lst"] as K[]) {
      const [tx, ty] = OLD[t]!;
      s1.push(
        ...leg([340, 198], [tx, ty + 23], 3, (x, y) =>
          frame(OLD, OLD_EDGES, { ...hl }, nul(x, y))
        )
      );
      hl[t] = "cmp";
      s1.push(frame(OLD, OLD_EDGES, { ...hl }));
    }

    const s2 = [
      ...tween(10, t => {
        const pos: Pos = {};
        for (const k of Object.keys(OLD) as K[]) {
          if (k === "nul") {
            const w = Math.min(1, Math.max(0, (t - 0.4) / 0.6));
            pos[k] =
              w < 0.5
                ? [lerp(OLD[k]![0], NEW[k]![0], w * 2), OLD[k]![1]]
                : [NEW[k]![0], lerp(OLD[k]![1], NEW[k]![1], (w - 0.5) * 2)];
          } else {
            const u = Math.min(1, t / 0.4);
            pos[k] = [
              lerp(OLD[k]![0], NEW[k]![0], u),
              lerp(OLD[k]![1], NEW[k]![1], u),
            ];
          }
        }
        if (t >= 0.5) pos.objq = NEW.objq;
        const e: Edge[] = [
          ["str", "obj"],
          ["int", "obj"],
          ["lst", "obj"],
        ];
        if (t >= 0.5) e.push(["obj", "objq"], ["nul", "objq"]);
        return frame(pos, e, t === 1 ? { objq: "cmp" } : {});
      }),
    ];
    s2.push(...hold(2, s2[s2.length - 1]));

    const f3 = (hl: Partial<Record<K, string>>, extra = "") =>
      frame(NEW, NEW_EDGES, hl, extra);
    const s3 = [
      ...leg([430, 100], [268, 100], 5, (x, y) => f3({}, nul(x, y))),
      ...hold(
        2,
        f3({ obj: "off" }, nul(268, 100) + text(268, 80, "X", "h mut"))
      ),
      ...leg([268, 100], [430, 100], 3, (x, y) => f3({}, nul(x, y))),
      ...leg([430, 100], [412, 36], 4, (x, y) => f3({}, nul(x, y))),
      f3({ objq: "cmp" }),
    ];

    const SQ: Pt = [340, 100];
    const f4 = (extra = "", hl: Partial<Record<K, string>> = {}) =>
      frame(
        { ...NEW, sq: SQ },
        [...NEW_EDGES, ["sq", "objq", "wire blue"]],
        hl,
        extra
      ) +
      line(110, 161, 300, 108, "wire blue") +
      line(438, 100, 382, 100, "wire blue");
    const s4 = [
      f4(),
      ...tween(5, t => {
        const a: Pt = [lerp(110, 279, t), lerp(158, 104, t)];
        const b: Pt = [lerp(424, 402, t), 100];
        return f4(pill(a[0], a[1], "값") + nul(b[0], b[1]));
      }),
      ...hold(2, f4("", { sq: "cmp" })),
    ];

    const NE: K[] = ["str", "int", "lst", "nul"];
    const grow = (n: number, t: number) =>
      NE.map((k, i) => {
        const u = i < n ? 1 : i === n ? t : 0;
        const b = NEW[k]!;
        return u
          ? line(
              NEV[0],
              NEV[1] - 14,
              lerp(NEV[0], b[0], u),
              lerp(NEV[1] - 14, b[1] + 14, u),
              "wire faint dash"
            )
          : "";
      }).join("");
    const f5 = (extra = "", ok = false, drawn = grow(4, 1)) => {
      const pos: Pos = { ...NEW, nev: NEV };
      return (
        frame(pos, NEW_EDGES, { nev: "cmp" }) +
        drawn +
        box(590, 215, 100, 30, "throw 함수", "box") +
        line(540, 225, 382, 240, "wire hot") +
        text(470, 258, "반환 타입", "sm mut") +
        rectSlot() +
        extra +
        (ok ? text(622, 170, "X", "h mut") : "")
      );
    };
    const s5 = [
      ...NE.flatMap((_, i) => [0.5, 1].map(t => f5("", false, grow(i, t)))),
      ...leg([590, 197], [590, 176], 4, (x, y) => f5(pill(x, y, "값"))),
      ...hold(3, f5(pill(590, 176, "값"), true)),
    ];

    return [
      scene(
        s1,
        "예전에는 Null 이 모든 타입 아래에 놓여 어느 변수에든 null 이 들어갔습니다."
      ),
      scene(s2, "Null 이 계층 아래에서 빠져나와 Object 와 나란히 놓입니다."),
      scene(s3, "null 은 Object 에는 못 들어가고 Object? 에는 들어갑니다."),
      scene(s4, "String? 은 String 과 Null 의 합집합으로 볼 수 있습니다."),
      scene(
        s5,
        "예를 들어 항상 예외를 던지는 함수의 반환 타입이 Never 입니다."
      ),
    ];
  },
};

function rectSlot() {
  return (
    '<rect x="560" y="124" width="60" height="26" rx="6" class="soft" />' +
    text(590, 141, "결과", "sm mut")
  );
}
