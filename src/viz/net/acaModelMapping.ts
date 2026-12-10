import {
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
const B1 = 235;
const B2 = 450;
const Y = [105, 215];
const CW = 100;
const CH = 30;
const X = [40, 262, 540];

/** 경계를 넘으며 모델을 새로 만드는 매핑 개수. */
export const MAPPINGS = [0, 2];
/** 레이어 슬롯별 모델 이름. 간단한 앱은 데이터 모델을 UI 에서도 쓴다. */
export const MODELS = [
  ["UserDto", "UserDto"],
  ["UserDto", "User", "UserUiModel"],
];
/** 서버 필드 이름이 바뀌었을 때 코드를 고쳐야 하는 슬롯. 분리한 쪽은 첫 매핑만 고친다. */
export const REACH = [[0, 1], [0]];

const LANES = [
  [
    { x: X[0], label: "UserDto", cls: "bluebox" },
    { x: X[2], label: "UserDto", cls: "bluebox" },
  ],
  [
    { x: X[0], label: "UserDto", cls: "bluebox" },
    { x: X[1], label: "User", cls: "act" },
    { x: X[2], label: "UserUiModel", cls: "cmp" },
  ],
];

type St = {
  head: string;
  fill: [number, number];
  fld?: [number[], number[]];
  dots?: Pt[];
  dx?: number;
  tags?: number;
  ui?: boolean;
  fix?: boolean;
  cost?: boolean;
};

const draw = (s: St) => {
  let g =
    text(16, 24, s.head, "h", "start") +
    text(X[0] + CW / 2, 52, "데이터", "sm mut") +
    text(X[1] + CW / 2, 52, "도메인", "sm mut") +
    text(X[2] + CW / 2, 52, "UI", "sm mut") +
    line(B1, 62, B1, Y[1] + 24, "wire dash") +
    line(B2, 62, B2, Y[1] + 24, "wire dash") +
    text(
      16,
      Y[0] - 28,
      "간단한 앱" + (s.cost ? " · 매핑 " + MAPPINGS[0] : ""),
      "sm b",
      "start"
    ) +
    text(
      16,
      Y[1] - 28,
      "경계마다 분리" + (s.cost ? " · 매핑 " + MAPPINGS[1] : ""),
      "sm b",
      "start"
    );
  LANES.forEach((slots, l) =>
    slots.forEach((c, i) => {
      const on = i < s.fill[l];
      const x = i === 0 ? c.x + (s.dx ?? 0) : c.x;
      g += rect(x, Y[l] - CH / 2, CW, CH, on ? c.cls : "off", 6);
      if (on)
        g += text(
          x + CW / 2,
          Y[l] + 4,
          c.label,
          "b" + (c.cls === "cmp" ? " hot" : " inv")
        );
      if (on && s.fld?.[l].includes(i))
        g += rect(x + CW - 20, Y[l] + CH / 2 - 5, 14, 7, "act", 2);
    })
  );
  if (s.tags !== undefined)
    [B1, B2].forEach((b, i) => {
      g += text(
        b,
        Y[1] + 38,
        "매핑 " + (i + 1),
        s.tags! > i ? "sm hot b" : "sm mut"
      );
    });
  if (s.fix) g += text(B1, Y[1] + 38, "매핑 1 수정", "sm hot b");
  if (s.ui) g += text(X[2] + CW / 2, Y[0] + 38, "UI 코드 수정", "sm hot b");
  (s.dots ?? []).forEach(
    (p, i) =>
      (g += `<circle cx="${p[0]}" cy="${p[1]}" r="6" class="${i ? "bluebox" : "act"}" />`)
  );
  return g;
};

const sc = (caption: string, st: St[]): Scene => {
  const steps = st.map(draw);
  return { svg: steps[steps.length - 1], steps, stepMs: 60, caption };
};
const lane = (l: number, from: number, to: number, n: number) =>
  moveAlong(
    [
      [X[from] + CW, Y[l]],
      [X[to] - 8, Y[l]],
    ],
    n,
    (x, y) => [x, y] as Pt
  );

export const viz: NetViz = {
  title: "경계를 넘을 때 모델이 바뀌는 방식",
  label:
    "간단한 앱은 데이터 모델을 UI 까지 쓰고 분리한 구조는 경계마다 매핑하며 필드 이름 변경 때 고칠 곳이 달라지는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const s1 = tween(
      10,
      t =>
        ({ head: "시작", fill: [1, 1], dx: Math.round(-X[0] * (1 - t)) }) as St
    );
    const s2: St[] = [
      ...lane(0, 0, 2, 14).map(
        p => ({ head: "모델 공유", fill: [1, 1], dots: [p] }) as St
      ),
      ...tween(3, () => ({ head: "모델 공유", fill: [2, 1] }) as St),
    ];
    const toLane1 = (n: number) =>
      moveAlong(
        [
          [X[0] + CW, Y[1]],
          [X[1] - 8, Y[1]],
        ],
        n,
        (x, y) => [x, y] as Pt
      );
    const toUi = (n: number) =>
      moveAlong(
        [
          [X[1] + CW, Y[1]],
          [X[2] - 8, Y[1]],
        ],
        n,
        (x, y) => [x, y] as Pt
      );
    const s3: St[] = [
      ...toLane1(8).map(
        p => ({ head: "모델 분리", fill: [2, 1], dots: [p], tags: 0 }) as St
      ),
      ...tween(2, () => ({ head: "모델 분리", fill: [2, 2], tags: 1 }) as St),
      ...toUi(8).map(
        p => ({ head: "모델 분리", fill: [2, 2], dots: [p], tags: 1 }) as St
      ),
      ...tween(3, () => ({ head: "모델 분리", fill: [2, 3], tags: 2 }) as St),
    ];
    const f0: [number[], number[]] = [[0], [0]];
    const toB1 = moveAlong(
      [
        [X[0] + CW, Y[1]],
        [B1 - 22, Y[1]],
      ],
      14,
      (x, y) => [x, y] as Pt
    );
    const both = lane(0, 0, 2, 14).map((p, k) => [p, toB1[k]]);
    const s4: St[] = [
      ...tween(
        4,
        () => ({ head: "필드 이름 변경(예시)", fill: [2, 3], fld: f0 }) as St
      ),
      ...both.map(
        ([p, q]) =>
          ({
            head: "필드 이름 변경(예시)",
            fill: [2, 3],
            fld: f0,
            dots: [p, q],
          }) as St
      ),
      ...tween(
        4,
        () =>
          ({
            head: "필드 이름 변경(예시)",
            fill: [2, 3],
            fld: [[0, 1], [0]],
            ui: true,
            fix: true,
          }) as St
      ),
    ];
    const s5 = tween(
      6,
      () =>
        ({
          head: "정리",
          fill: [2, 3],
          fld: [[0, 1], [0]],
          ui: true,
          fix: true,
          cost: true,
        }) as St
    );
    return [
      sc("두 구조 모두 데이터 레이어의 모델에서 시작합니다.", s1),
      sc(
        "간단한 앱에서는 데이터 레이어 모델을 UI 까지 그대로 써도 됩니다.",
        s2
      ),
      sc(
        "경계를 넘을 때마다 경계 전용 모델로 매핑해 UserDto, User, UserUiModel 이 됩니다.",
        s3
      ),
      sc(
        "예시로 필드 이름이 바뀌면 공유한 쪽은 UI 코드를, 분리한 쪽은 매핑 1 만 고칩니다.",
        s4
      ),
      sc(
        "분리하면 매핑이 2개 늘어나는 대신, 이 예시의 이름 변경은 UI 코드까지 가지 않습니다.",
        s5
      ),
    ];
  },
};
