import { line, text, type NetViz, type Scene } from "./svg.ts";
import { chip, go, hold, sc } from "./ksealedKit.ts";

const GX = [190, 360, 530];
export const GL = ["1.6 이전", "1.6", "1.7 이상"];
export const KINDS = ["통과", "경고", "오류"];
export const EXPR_KINDS = KINDS.map(() => "오류");
const CLS: Record<string, string> = {
  통과: "cmp",
  경고: "bluebox",
  오류: "act",
};

type Lane = { y: number; label: string; w: number; x: number; kinds: string[] };

const draw = (head: string, lanes: Lane[], H: number) => {
  let g = text(16, 24, head, "h", "start");
  GX.forEach((x, i) => {
    g +=
      line(x, 62, x, H - 14, "wire faint") + chip(x, 44, 90, GL[i], "box", 24);
  });
  for (const l of lanes) {
    const n = GX.filter(g => l.x > g).length;
    g += line(40, l.y, 640, l.y, "wire faint");
    for (let k = 0; k < n; k++)
      g += chip(GX[k], l.y + 27, 48, l.kinds[k], CLS[l.kinds[k]], 20);
    g += chip(l.x, l.y, l.w, l.label, n ? CLS[l.kinds[n - 1]] : "box");
  }
  return g;
};

const run = (
  head: string,
  lanes: Omit<Lane, "x">[],
  from: number,
  to: number,
  n: number,
  H: number
) => {
  const at = (x: number) =>
    draw(
      head,
      lanes.map(l => ({ ...l, x })),
      H
    );
  return [
    at(from),
    ...go(
      [
        [from, 0],
        [to, 0],
      ],
      n
    ).map(p => at(p[0])),
  ];
};

const one = (label: string, kinds: string[], w = 120) => [
  { y: 130, label, w, kinds },
];

export const viz: NetViz = {
  title: "분기가 빠진 when 은 쓰임과 버전에 따라 결과가 갈립니다",
  label:
    "분기가 빠진 when 식은 Kotlin 1.6 이전, 1.6, 1.7 이상 모두 오류이고 sealed, enum, Boolean 대상 문장은 통과, 경고, 오류로 바뀌는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const expr = run(
      "when 식",
      one("분기 빠진 식", EXPR_KINDS, 100),
      70,
      590,
      12,
      250
    );
    const s2 = run("when 문장", one("분기 빠진 문장", KINDS), 70, 440, 10, 250);
    const s3 = run("when 문장", one("분기 빠진 문장", KINDS), 440, 600, 6, 250);
    const lanes = [80, 135, 190].map((y, i) => ({
      y,
      label: ["sealed", "enum", "Boolean"][i],
      w: 76,
      kinds: KINDS,
    }));
    const s4 = run("문장 when 의 대상", lanes, 70, 600, 14, 250);
    return [
      sc("식으로 쓴 when 은 버전과 상관없이 항상 완전해야 합니다.", expr),
      sc(
        "sealed, enum, Boolean 대상 문장 when 은 1.6 이전에는 분기를 빠뜨려도 통과했고 1.6 에서 경고가 붙습니다.",
        s2
      ),
      sc("1.7 부터는 sealed, enum, Boolean 대상 문장이 컴파일 오류가 됩니다.", [
        ...s3,
        ...hold(s3[s3.length - 1], 3),
      ]),
      sc(
        "sealed, enum, Boolean 을 대상으로 하는 문장 when 이 같은 경로를 지납니다.",
        [...s4, ...hold(s4[s4.length - 1], 2)]
      ),
    ];
  },
};
