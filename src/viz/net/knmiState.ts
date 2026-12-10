import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
const pt = (x: number, y: number): P => [x, y];

const chip = (x: number, y: number, s: string, w = 36, cls = "bluebox") =>
  rect(x - w / 2, y - 12, w, 24, cls, 5) + text(x, y + 4, s, "b inv");

type F = { acc?: boolean; fill?: boolean; chip?: P; x?: boolean };

function frame(f: F): string {
  let g = rect(40, 40, 200, 110, "panel") + text(140, 60, "인터페이스", "h");
  g += f.acc
    ? rect(80, 84, 120, 52, "cmp") + text(140, 115, "get()", "sm mono")
    : text(140, 115, "저장 칸 없음", "sm mut");
  g += rect(440, 40, 200, 110, "panel") + text(540, 60, "구현 클래스", "h");
  g +=
    rect(480, 84, 120, 52, f.fill ? "cmp" : "box") +
    text(540, 98, "필드", "sm mut");
  if (f.chip) g += chip(f.chip[0], f.chip[1], "0");
  if (f.x)
    g +=
      text(214, 117, "X", "h hot") + text(140, 176, "컴파일 오류", "sm b hot");
  return g;
}

const frame4 = (t: number, chips: [P, P] | null, hl: boolean): string => {
  const cell = (y: number, s: string) =>
    rect(420, y - 20, 130, 40, hl ? "cmp" : "box") +
    text(485, y - 4, s, "sm b");
  const itf = (y: number, s: string) =>
    rect(35, y - 20, 130, 40, "box") +
    text(100, y - 3, s, "sm b") +
    text(100, y + 13, "저장 칸 없음", "sm mut");
  const w = (y1: number, y2: number) =>
    arrow(165, y1, lerp(165, 420, t), lerp(y1, y2, t), "wire");
  return (
    rect(330, 30, 310, 190, "panel") +
    text(485, 50, "구현 클래스", "h") +
    w(70, 100) +
    w(170, 170) +
    cell(100, "필드 a") +
    cell(170, "필드 b") +
    itf(70, "인터페이스 1") +
    itf(170, "인터페이스 2") +
    (chips
      ? chip(chips[0][0], chips[0][1], "a 선언", 56) +
        chip(chips[1][0], chips[1][1], "b 선언", 56)
      : "")
  );
};

export const viz: NetViz = {
  title: "인터페이스에는 저장 칸이 없고 구현 클래스에만 있다",
  label:
    "초기값 0 이 인터페이스에서는 들어갈 칸이 없어 튕기고 접근자는 값을 계산해 돌려주며, 프로퍼티 선언이 구현 클래스로 내려와 필드를 채우는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const s1 = [
      ...moveAlong(
        [
          [340, 112],
          [258, 112],
        ],
        4,
        pt
      ).map(p => frame({ chip: p })),
      ...tween(3, () => frame({ chip: [258, 112], x: true })),
      ...moveAlong(
        [
          [258, 112],
          [340, 112],
        ],
        4,
        pt
      ).map(p => frame({ chip: p, x: true })),
      frame({ x: true }),
    ];
    const s2 = [
      ...moveAlong(
        [
          [340, 112],
          [210, 112],
        ],
        5,
        pt
      ).map(p => frame({ acc: true }) + circle(p[0], p[1], 6, "act")),
      ...moveAlong(
        [
          [210, 112],
          [340, 112],
        ],
        5,
        pt
      ).map(p => frame({ acc: true }) + chip(p[0], p[1], "1", 28)),
    ];
    const s3 = [
      ...moveAlong(
        [
          [340, 112],
          [540, 120],
        ],
        5,
        pt
      ).map(p => frame({ acc: true, chip: p })),
      ...tween(3, () => frame({ acc: true, fill: true, chip: [540, 120] })),
    ];
    const g1 = moveAlong(
      [
        [165, 70],
        [485, 108],
      ],
      6,
      pt
    );
    const g2 = moveAlong(
      [
        [165, 170],
        [485, 178],
      ],
      6,
      pt
    );
    const s4 = [
      ...tween(3, k => frame4(k, null, false)),
      ...g1.map((a, i) => frame4(1, [a, g2[i]], false)),
      frame4(1, null, true),
    ];
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 130,
      caption,
    });
    return [
      sc(s1, "초기값 0 칩이 인터페이스에 닿자 튕기고 컴파일 오류가 남습니다."),
      sc(s2, "get() 호출이 들어갔다가 계산한 값 1 을 돌려줍니다."),
      sc(s3, "0 칩이 구현 클래스의 필드 칸을 채웁니다."),
      sc(
        s4,
        "인터페이스 1 과 2 의 프로퍼티 선언 칩이 구현 클래스로 내려와 필드를 하나씩 채웁니다."
      ),
    ];
  },
};
