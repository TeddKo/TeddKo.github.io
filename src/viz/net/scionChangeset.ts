import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const CHAIN = ["C1", "C2", "C3", "C4"];
export const DERIVED = [
  "blame",
  "경로 히스토리",
  "commit-graph skip list",
  "복사 탐지",
  "경로 기반 파일 검색",
];

const XS = [34, 128, 222, 316];
const MX = XS.map(x => x + 38);
const SY = 100;
const MY = SY + 22;

type W = {
  made: boolean;
  ptr?: number;
  hl?: boolean;
  refTxt?: string;
  refHl?: boolean;
  extra?: string;
  over?: string;
};

function wal(o: W): string {
  let g =
    rect(20, 56, 400, 120, "panel", 8) +
    text(32, 76, "서버 · write-ahead log", "sm mut", "start");
  CHAIN.forEach((c, i) => {
    const made = i < 3 || o.made;
    g += rect(
      XS[i],
      SY,
      76,
      44,
      made ? (i === 3 && o.hl ? "cmp" : "box") : "off",
      6
    );
    g += text(MX[i], MY + 4, c, made ? "b" : "b mut");
    if (i > 0 && made) g += arrow(XS[i], MY, XS[i - 1] + 76, MY, "wire");
  });
  g += o.extra ?? "";
  if (o.ptr !== undefined) {
    g +=
      rect(470, 40, 170, 44, o.refHl ? "cmp" : "box", 6) +
      text(555, 58, "Spanner 의 한 행", "b");
    g += text(555, 76, o.refTxt ?? "main → C3", "sm mono mut");
    g += arrow(520, 84, o.ptr, SY - 2, "wire hot");
  }
  return g + (o.over ?? "");
}

const along = (pts: [number, number][], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as [number, number]);

function created(): string[] {
  const client =
    rect(30, 196, 90, 40, "box", 6) + text(75, 220, "클라이언트", "b");
  const chip = ([x, y]: [number, number]) => circle(x, y, 6, "act");
  const to = along(
    [
      [75, 196],
      [MX[3], 168],
      [MX[3], SY + 50],
    ],
    6
  ).map(p => wal({ made: false, ptr: MX[2], over: client + chip(p) }));
  const rd = [250, 354, 458];
  const after = tween(5, f => {
    const k = Math.ceil(f * 3);
    let g = client;
    for (let i = 0; i < k; i++) {
      const lf = Math.min(1, f * 3 - i);
      g += line(
        rd[i],
        210,
        lerp(rd[i], MX[3], lf),
        lerp(210, SY + 44, lf),
        "wire faint"
      );
    }
    for (let i = 0; i < k; i++)
      g +=
        rect(rd[i] - 24, 208, 48, 24, "box", 6) +
        text(rd[i], 224, "조회", "sm");
    return wal({
      made: true,
      hl: true,
      ptr: MX[2],
      over: g + (k === 3 ? text(354, 254, "만든 즉시 어디서나", "sm mut") : ""),
    });
  });
  return [...to, ...after];
}

function content(): string[] {
  const FX = [316, 356, 396];
  const base = (fy: number, lf: number, fill: boolean, label: boolean) => {
    let g =
      arrow(XS[3], MY, XS[2] + 76, MY, "wire hot") +
      text(307, 94, "첫 번째 부모", "sm hot");
    FX.forEach((x, i) => {
      g += line(x + 17, fy + 20, x + 17, lerp(fy + 20, 236, lf), "wire");
      g +=
        rect(x, fy, 34, 20, "box", 4) +
        text(x + 17, fy + 14, "f" + (i + 1), "sm b");
      g += rect(x, 236, 34, 16, lf >= 1 && fill ? "bluebox" : "off", 8);
      if (lf >= 1 && fill)
        g += text(x + 17, 248, ["a3f", "7c1", "e09"][i], "sm mono");
    });
    if (label)
      g +=
        text(306, 209, "바뀐 파일", "sm mut", "end") +
        text(
          438,
          248,
          "압축 blob 의 content-addressed 포인터",
          "sm mut",
          "start"
        );
    return wal({ made: true, hl: true, extra: g });
  };
  return [
    ...tween(4, f => base(lerp(130, 196, f), 0, false, f === 1)),
    ...tween(4, f => base(196, f, false, true)),
    ...tween(3, f => base(196, 1, f >= 0.5, true)),
  ];
}

function refMove(): string[] {
  const chip = ([x, y]: [number, number]) => circle(x, y, 6, "act");
  const cas = text(555, 32, "C3 일 때만 C4 로", "sm hot");
  const to = along(
    [
      [MX[3], SY - 2],
      [470, 66],
    ],
    4
  ).map(p => wal({ made: true, ptr: MX[2], over: cas + chip(p) }));
  const swing = tween(5, f =>
    wal({
      made: true,
      ptr: lerp(MX[2], MX[3], f),
      refHl: true,
      refTxt: f === 1 ? "main → C4" : "main → C3",
      over: cas,
    })
  );
  return [
    ...to,
    ...swing,
    wal({ made: true, ptr: MX[3], refTxt: "main → C4", over: cas }),
  ];
}

function derived(): string[] {
  const RY = (i: number) => 96 + i * 30;
  const A = 190;
  const B = 400;
  const frame = (t: number) => {
    let g = "";
    g += rect(A, 40, 76, 34, "box", 6) + text(A + 38, 62, "C3", "b");
    g += rect(B, 40, 76, 34, "box", 6) + text(B + 38, 62, "C4", "b");
    g += arrow(B, 57, A + 76, 57, "wire");
    const chips: string[] = [];
    DERIVED.forEach((d, i) => {
      g += text(A - 12, RY(i) + 14, d, "sm b", "end");
      g += rect(A, RY(i), 76, 20, "bluebox", 4);
      g += line(A + 76, RY(i) + 10, B, RY(i) + 10, "wire faint");
      const u = Math.max(0, Math.min(1, (t * 10 - i * 1.2) / 5));
      g += rect(B, RY(i), 76, 20, u >= 1 ? "bluebox" : "off", 4);
      if (u > 0 && u < 1)
        chips.push(circle(lerp(A + 76, B, u), RY(i) + 10, 6, "act"));
    });
    return g + chips.join("");
  };
  return tween(11, f => frame(f));
}

export const viz: NetViz = {
  title: "changeset 은 서버에서 만들어지고, ref 는 따로 움직입니다",
  label:
    "서버가 changeset 을 만들어 log 에 붙이고, changeset 이 바뀐 파일 목록과 blob 포인터를 담으며, ref 가 Spanner 한 행의 CAS 로 따로 움직이고, 파생 데이터가 부모로부터 계산되는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const mk = (caption: string, steps: string[]): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    return [
      mk(
        "클라이언트의 커밋이 서버 log 에 C4 로 붙고, ref 는 아직 C3 에 있으며 조회가 바로 닿습니다.",
        created()
      ),
      mk(
        "첫 번째 부모 기준으로 바뀐 파일 f1~f3 이 내려와 각각 blob 포인터로 이어집니다.",
        content()
      ),
      mk(
        "C4 에서 요청 칩이 Spanner 의 한 행으로 가고, ref 가 C3 에서 C4 로 넘어갑니다.",
        refMove()
      ),
      mk(
        "C3 에서 C4 로 다섯 가지 파생 데이터가 차례로 이어져 계산됩니다.",
        derived()
      ),
    ];
  },
};
