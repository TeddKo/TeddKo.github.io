import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const CHAIN = ["UI", "ViewModel", "UseCase", "Repository", "DataSource"];

type Box = [number, number, number, number];
const UI: Box = [10, 55, 90, 60];
const VM: Box = [135, 55, 100, 60];
const UC: Box = [270, 55, 90, 60];
const RP: Box = [395, 55, 100, 60];
const DB: Box = [530, 55, 140, 60];
const RM: Box = [530, 145, 140, 60];
const CY = 85;
const VX = 150;
const SY = 140;
const SKIP: [number, number][] = [
  [VX, CY],
  [VX, SY],
  [445, SY],
  [445, CY],
];

type St = {
  head: string;
  ui?: number;
  vm?: number;
  db?: number;
  hl?: Box;
  skip?: boolean;
  own?: boolean;
  sync?: boolean;
  dot?: [number, number, string, number];
};

const node = (
  [x, y, w, h]: Box,
  label: string,
  n: number,
  hl: boolean,
  cls = "box"
) => {
  let g =
    rect(x, y, w, h, hl ? "cmp" : cls, 6) +
    text(x + w / 2, y + 18, label, "b" + (cls === "off" ? " mut" : ""));
  if (n >= 0)
    for (let i = 0; i < 3; i++)
      g += rect(
        x + 12 + i * 20,
        y + h - 22,
        16,
        14,
        i < n ? "bluebox" : "off",
        3
      );
  return g;
};

const draw = (s: St) => {
  const on = (b: Box) => s.hl === b;
  return (
    text(16, 24, s.head, "h", "start") +
    rect(4, 32, 250, 183, "soft", 8) +
    text(14, 46, "UI 레이어", "sm mut", "start") +
    rect(258, 32, 120, 183, "soft", 8) +
    text(268, 46, "도메인(선택)", "sm mut", "start") +
    rect(382, 32, 294, 183, "soft", 8) +
    text(392, 46, "데이터 레이어", "sm mut", "start") +
    arrow(100, CY, 135, CY) +
    arrow(235, CY, 270, CY) +
    arrow(360, CY, 395, CY) +
    arrow(495, CY, 530, CY) +
    arrow(495, 100, 530, 165, "wire") +
    (s.sync ? arrow(600, 145, 600, 115, "wire dash") : "") +
    (s.skip
      ? line(VX, CY + 30, VX, SY, "wire dash") +
        line(VX, SY, 445, SY, "wire dash") +
        arrow(445, SY, 445, CY + 30, "wire dash") +
        text(300, SY + 16, "UseCase 생략 가능", "sm mut")
      : "") +
    (s.own ? text(205, 129, "상태 소유자", "sm hot b") : "") +
    node(UI, "UI", s.ui ?? 0, on(UI)) +
    node(VM, "ViewModel", s.vm ?? 0, on(VM)) +
    node(UC, "UseCase", -1, false, "off") +
    node(RP, "Repository", -1, on(RP)) +
    node(DB, "Room (SSOT)", s.db ?? 2, on(DB)) +
    node(RM, "Retrofit", -1, false) +
    circle(30, 250, 6, "act") +
    text(42, 254, "이벤트", "sm mut", "start") +
    circle(110, 250, 6, "bluebox") +
    text(122, 254, "데이터·UiState", "sm mut", "start") +
    circle(250, 250, 5, "box") +
    text(262, 254, "의존", "sm mut", "start") +
    (s.dot ? circle(s.dot[0], s.dot[1], s.dot[3], s.dot[2]) : "")
  );
};

const go = (
  a: [number, number],
  b: [number, number],
  n: number,
  cls: string,
  r = 6
) =>
  moveAlong(
    [a, b],
    n,
    (x, y) => [x, y, cls, r] as [number, number, string, number]
  );
const sc = (caption: string, st: St[]): Scene => {
  const steps = st.map(draw);
  return { svg: steps[steps.length - 1], steps, stepMs: 70, caption };
};

export const viz: NetViz = {
  title: "클릭 한 번이 레이어를 오가는 길",
  label:
    "UI 의 이벤트가 ViewModel 을 거쳐 Repository 쪽으로 가고, Retrofit 응답이 Room 에 쓰인 뒤 UiState 가 UI 로 돌아오는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const s1: St[] = [
      ...go([30, CY], [600, CY], 9, "box", 5).map(d => ({
        head: "의존 방향",
        dot: d,
      })),
      ...moveAlong(
        SKIP,
        8,
        (x, y) => [x, y, "box", 5] as [number, number, string, number]
      ).map(d => ({
        head: "의존 방향",
        skip: true,
        dot: d,
      })),
      ...tween(2, () => ({ head: "의존 방향", skip: true })),
    ];
    const s2: St[] = [
      ...tween(2, () => ({
        head: "이벤트",
        hl: UI,
        dot: [55, CY, "act", 7] as [number, number, string, number],
      })),
      ...moveAlong(
        [[55, CY], ...SKIP],
        13,
        (x, y) => [x, y, "act", 6] as [number, number, string, number]
      ).map(d => ({
        head: "이벤트",
        skip: true,
        dot: d,
      })),
    ];
    const s3: St[] = [
      ...go([600, 175], [600, 100], 8, "bluebox").map(d => ({
        head: "동기화",
        sync: true,
        dot: d,
      })),
      ...tween(3, () => ({ head: "동기화", sync: true, db: 3, hl: DB })),
    ];
    const s4: St[] = [
      ...moveAlong(
        [
          [600, CY],
          [445, CY],
          [445, SY],
          [VX, SY],
          [VX, CY],
        ],
        13,
        (x, y) => [x, y, "bluebox", 6] as [number, number, string, number]
      ).map(d => ({
        head: "상태",
        db: 3,
        skip: true,
        dot: d,
      })),
      ...tween(3, () => ({ head: "상태", db: 3, vm: 3, hl: VM, own: true })),
    ];
    const s5: St[] = [
      ...go([VX, CY], [55, CY], 6, "bluebox").map(d => ({
        head: "렌더링",
        db: 3,
        vm: 3,
        own: true,
        dot: d,
      })),
      ...tween(4, f => ({
        head: "렌더링",
        db: 3,
        vm: 3,
        own: true,
        ui: f > 0.3 ? 3 : 0,
        hl: UI,
      })),
    ];
    return [
      sc(
        "의존은 UI 레이어에서 데이터 레이어로 한 방향이고, 도메인(UseCase)은 건너뛸 수도 있습니다.",
        s1
      ),
      sc(
        "클릭 같은 이벤트가 UI 에서 ViewModel 을 거쳐 Repository 쪽으로 갑니다.",
        s2
      ),
      sc(
        "오프라인 우선 예시에서는 원격 응답이 Room 에 쓰이고, 화면이 읽는 값은 Room 하나뿐입니다.",
        s3
      ),
      sc(
        "Room 의 변경이 Repository 를 거쳐 ViewModel 의 UiState 만 바꿉니다.",
        s4
      ),
      sc(
        "UiState 가 UI 로 전달되면 UI 는 받은 상태로 다시 그리기만 합니다.",
        s5
      ),
    ];
  },
};
