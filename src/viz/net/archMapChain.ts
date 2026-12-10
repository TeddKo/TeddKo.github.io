import {
  arrow,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

const BOXES = ["요청 DTO", "커맨드", "도메인 객체", "저장용 행"];
const X = [20, 190, 360, 530];
const EXT = "act";
const CORE = "bluebox";

const sc = (steps: string[], caption: string, stepMs = 120): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

type St = {
  chips: string[];
  move?: { x: number; cls: string };
  label?: [number, string];
  newHave?: number;
  newChip?: number;
};

const chip = (x: number, cls: string) =>
  rect(x - 40, 106, 80, 24, cls, 12) + text(x, 123, "수량", "b sm inv");

function draw(s: St): string {
  const fix = s.newHave ?? 0;
  let g = text(16, 24, "매핑 사슬(예시)", "h", "start");
  BOXES.forEach((n, i) => {
    g +=
      rect(X[i], 70, 130, 110, i < fix ? "cmp" : "box", 6) +
      text(X[i] + 65, 92, n, "b sm");
    if (i < s.chips.length) g += chip(X[i] + 65, s.chips[i]);
    if (i < fix)
      g +=
        rect(X[i] + 25, 142, 80, 24, "box", 12) +
        text(X[i] + 65, 159, "새 필드", "b sm hot");
    if (i < 3) g += arrow(X[i] + 132, 118, X[i + 1] - 2, 118, "wire ink");
  });
  if (s.label) g += text(X[s.label[0]] + 150, 100, s.label[1], "b sm hot");
  if (s.move) g += chip(s.move.x, s.move.cls);
  if (s.newChip !== undefined)
    g +=
      rect(s.newChip - 40, 142, 80, 24, "box", 12) +
      text(s.newChip, 159, "새 필드", "b sm hot");
  if (fix) g += text(340, 214, "고칠 곳 " + fix + " (예시)", "b hot");
  return g;
}

const hop = (i: number, chips: string[], conv: boolean, label: string) => {
  const to = conv ? (chips[i] === EXT ? CORE : EXT) : chips[i];
  const half = (X[i] + X[i + 1]) / 2 + 65;
  const frames = moveAlong(
    [
      [X[i] + 65, 118],
      [X[i + 1] + 65, 118],
    ],
    9,
    x =>
      draw({
        chips,
        move: { x, cls: conv && x > half ? to : chips[i] },
        label: [i, label],
      })
  );
  frames[frames.length - 1] = draw({
    chips: [...chips, to],
    label: [i, label],
  });
  return frames;
};

const ALL = [EXT, CORE, CORE, EXT];
const addField = [
  draw({ chips: ALL, newHave: 1 }),
  ...[0, 1, 2].flatMap(i =>
    moveAlong(
      [
        [X[i] + 65, 154],
        [X[i + 1] + 65, 154],
      ],
      7,
      x => draw({ chips: ALL, newHave: i + 1, newChip: x })
    ).map((_, k, a) =>
      k === a.length - 1 ? draw({ chips: ALL, newHave: i + 2 }) : _
    )
  ),
];

export const viz: NetViz = {
  title: "필드 하나가 매핑을 따라 복사된다",
  label:
    "요청 DTO 의 수량 필드가 커맨드로 변환되고 도메인 객체로 그대로 전달된 뒤 저장용 행으로 변환되며, 새 필드를 추가하면 변환 지점마다 고쳐야 하는 매핑 사슬의 예",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    return [
      sc(hop(0, [EXT], true, "변환"), "요청 DTO 가 커맨드로 변환됩니다."),
      sc(
        hop(1, [EXT, CORE], false, "그대로"),
        "커맨드의 주문 항목은 도메인 객체에 그대로 전달됩니다."
      ),
      sc(
        hop(2, [EXT, CORE, CORE], true, "변환"),
        "도메인 객체가 저장용 행으로 변환됩니다."
      ),
      sc(
        addField,
        "새 필드를 추가하면 변환 지점마다 따로 고쳐야 합니다(예시)."
      ),
    ];
  },
};
