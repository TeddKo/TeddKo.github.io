import { arrow, line, lerp, text } from "./svg.ts";
import {
  W,
  along,
  chip,
  clamp,
  cross,
  gate,
  head,
  node,
  scene,
  tick,
  type Row,
} from "./kgenKit.ts";
import type { NetViz } from "./svg.ts";

export type Variance = "out" | "in" | "inv";

/** 컴파일된 Java 시그니처에 붙는 와일드카드. 매개변수의 final 이 아닌 인자에만 붙는다. */
export const wildcard = (
  v: Variance,
  position: "param" | "return",
  argFinal: boolean
) =>
  position === "param" && !argFinal
    ? { out: "? extends ", in: "? super ", inv: "" }[v]
    : "";

export type InteropCase = {
  src: string;
  from: string;
  to: string;
  wild: boolean;
};

const mk = (
  src: string,
  gen: string,
  arg: string,
  v: Variance,
  position: "param" | "return",
  argFinal = false
): InteropCase => {
  const w = wildcard(v, position, argFinal);
  return {
    src,
    from: gen + "<" + arg + ">",
    to: gen + "<" + w + arg + ">",
    wild: w !== "",
  };
};

export const CASES: InteropCase[] = [
  mk("매개변수", "List", "Number", "out", "param"),
  mk("매개변수", "Consumer", "Number", "in", "param"),
  mk("반환 타입", "List", "Number", "out", "return"),
  mk("String 은 final", "List", "String", "out", "param", true),
];

const hypo = (c: InteropCase) =>
  c.from.replace("<", "<" + wildcard("out", "param", false));

const row = (c: InteropCase): Row[] => [
  { cy: 125, from: c.from, to: c.to, kTo: c.wild ? "cat" : "plain" },
];

/** 반환값을 받은 Java 호출자가 쓰기를 시도한다. 와일드카드가 있으면 쓰기가 막힌다. */
const ret = (f: number) => {
  const c = CASES[2];
  const rows = [
    { cy: 62, label: "실제 반환", type: c.to, ok: true },
    { cy: 160, label: "가정: 와일드카드", type: hypo(c), ok: false },
  ];
  const m = clamp(f / 0.5);
  const w = clamp((f - 0.5) / 0.5);
  let g = "";
  rows.forEach(r => {
    const y = r.cy - 32;
    g +=
      node(20, y, 190, 64, r.label) +
      node(400, y, 260, 64, "Java 호출자", r.ok && w >= 1 ? "cmp" : "panel") +
      arrow(210, r.cy, 398, r.cy, "wire") +
      chip(lerp(115, 530, m), r.cy + 14, r.type, r.ok ? "plain" : "cat");
    if (m >= 1) {
      g += chip(
        lerp(260, r.ok ? 385 : 345, along(w, r.ok)),
        r.cy + 14,
        "Number",
        "num"
      );
      if (r.ok && w >= 1) g += tick(300, r.cy - 14);
      if (!r.ok && w >= 0.5) g += cross(300, r.cy - 14);
    }
  });
  return g;
};

/** String 은 final 이라 ? extends String 이 접혀 List<String> 으로 남는다. */
const fold = (f: number) => {
  const c = CASES[3];
  const x = lerp(110, 540, f);
  let g = gate(f, row(c), c.src, "Java 에서 보이는 타입", "컴파일");
  if (x >= 310)
    g +=
      chip(x, 58, hypo(c), "ghost") + line(x - 95, 58, x + 95, 58, "wire hot");
  return g;
};

const caps = [
  "List<Number> 칩이 컴파일 선을 지나며 ? extends 를 얻습니다.",
  "Consumer<Number> 칩은 컴파일 선을 지나며 ? super 를 얻습니다.",
  "반환값에 ? extends 가 붙었다면 Java 호출자의 쓰기가 막힙니다.",
  "String 은 final 이라 ? extends String 은 접혀 List<String> 으로 남습니다.",
];

export const viz: NetViz = {
  title: "Kotlin 시그니처가 Java 에 보이는 모습",
  label:
    "Kotlin 매개변수 타입이 Java 시그니처에서 와일드카드가 붙거나 붙지 않는 네 경우",
  W,
  H: 215,
  scenes: () => [
    scene(
      caps[0],
      10,
      f =>
        head("컴파일된 시그니처") +
        gate(f, row(CASES[0]), CASES[0].src, "Java 에서 보이는 타입", "컴파일")
    ),
    scene(
      caps[1],
      10,
      f =>
        head("컴파일된 시그니처") +
        gate(f, row(CASES[1]), CASES[1].src, "Java 에서 보이는 타입", "컴파일")
    ),
    scene(caps[2], 14, f => head("반환 타입") + ret(f)),
    scene(caps[3], 12, f => head("final 인자") + fold(f)),
  ],
};
