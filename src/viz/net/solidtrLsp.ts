import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
export type Err = "ISE" | "FNF" | "SEC";

export const ERR_NAME: Record<Err, string> = {
  ISE: "IllegalStateException",
  FNF: "FileNotFoundException",
  SEC: "SecurityException",
};
export const ROWS: { cause: string; how: string; err: Err }[] = [
  { cause: "iOS · 경로를 못 찾음", how: "error()", err: "ISE" },
  { cause: "Android · 경로·스트림이 null", how: "error()", err: "ISE" },
  {
    cause: "Android · file:// 파일 없음, content:// 열기 실패",
    how: "File.readBytes() · openInputStream",
    err: "FNF",
  },
  {
    cause: "Android · content:// 권한 없음",
    how: "openInputStream",
    err: "SEC",
  },
];
export const FAKES = 7;
export const inContract = (e: Err) => e === "ISE";

const ECLS: Record<Err, string> = { ISE: "act", FNF: "bluebox", SEC: "box" };
const RY = (i: number) => 44 + i * 52;
const RC = (i: number) => RY(i) + 22;
const SLOT: Pt = [267, 135];
const IBX = (k: number): Pt => [38 + k * 34, 112];

type S = {
  head: string;
  off?: boolean;
  inbox?: Err[];
  dots?: { p: Pt; cls: string; r?: number }[];
  gate?: "in" | "out" | "";
  bin?: number;
  moved?: number;
};

function draw(s: S): string {
  let wires = "";
  let boxes = "";
  let tags = "";
  for (let i = 0; i < ROWS.length; i++)
    wires += line(358, RC(i), 182, 135, "wire faint");
  boxes +=
    rect(10, 40, 170, 190, "box", 8) +
    rect(20, 150, 150, 56, s.bin ? "cmp" : "box", 6) +
    rect(205, 40, 125, 190, "box", 8) +
    circle(SLOT[0], SLOT[1], 11, s.gate === "in" ? "act" : "cmp");
  tags +=
    text(16, 20, s.head, "h", "start") +
    text(95, 60, "DocumentRepositoryImpl", "sm b") +
    text(95, 168, "suspendRunCatching", "sm b") +
    text(267, 60, "DocumentFileSource", "sm b") +
    text(267, 78, "readBytes", "sm mut") +
    text(267, 108, "계약", "sm mut") +
    text(267, 166, "IllegalStateException", "sm hot");
  if (s.gate)
    tags += text(267, 200, s.gate === "in" ? "계약 안" : "계약 밖", "sm hot b");
  ROWS.forEach((r, i) => {
    boxes += rect(360, RY(i), 304, 44, s.off ? "off" : "box", 6);
    tags +=
      text(372, RY(i) + 18, r.cause, "sm b", "start") +
      text(372, RY(i) + 35, r.how, "sm mut", "start");
  });
  let dots = "";
  (s.inbox ?? []).forEach((e, k) => {
    const p = s.moved && s.moved > 0 ? [IBX(k)[0] + 9, 191] : IBX(k);
    boxes +=
      s.bin && s.moved === 1 ? rect(p[0] - 11, 180, 22, 22, "cmp", 4) : "";
    dots += s.bin && s.moved === 1 ? "" : circle(p[0], p[1], 8, ECLS[e]);
  });
  dots += (s.dots ?? [])
    .map(d => circle(d.p[0], d.p[1], d.r ?? 7, d.cls))
    .join("");
  let lx = 16;
  for (const e of ["ISE", "FNF", "SEC"] as Err[]) {
    dots += circle(lx + 5, 258, 5, ECLS[e]);
    tags += text(lx + 14, 262, ERR_NAME[e], "sm mut", "start");
    lx += 200;
  }
  return wires + boxes + dots + tags;
}

const sc = (caption: string, steps: string[], stepMs = 100): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
const walk = (pts: Pt[], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as Pt);

function fly(
  rows: number[],
  base: Err[],
  head: string,
  hold: boolean
): string[] {
  const steps: string[] = [];
  const a = rows.map(i => walk([[358, RC(i)], SLOT], 4));
  const b = rows.map((_, k) => walk([SLOT, IBX(base.length + k)], 4));
  const dots = (ps: Pt[]) =>
    ps.map((p, k) => ({ p, cls: ECLS[ROWS[rows[k]].err] }));
  const gate = hold ? "out" : "in";
  const errs = rows.map(i => ROWS[i].err);
  a[0].forEach((_, j) =>
    steps.push(
      draw({ head, off: true, inbox: base, dots: dots(a.map(x => x[j])) })
    )
  );
  for (let h = 0; h < 2; h++)
    steps.push(
      draw({
        head,
        off: true,
        inbox: base,
        gate,
        dots: dots(
          rows.map(
            (_, k) =>
              [SLOT[0], SLOT[1] + (k - (rows.length - 1) / 2) * 16] as Pt
          )
        ),
      })
    );
  b[0].forEach((_, j) =>
    steps.push(
      draw({ head, off: true, inbox: base, gate, dots: dots(b.map(x => x[j])) })
    )
  );
  steps.push(draw({ head, off: true, inbox: [...base, ...errs] }));
  return steps;
}

function scene1(): Scene {
  const head = "문서에 닿지 못할 때";
  const out = ROWS.map((_, i) =>
    walk(
      [
        [182, 135],
        [358, RC(i)],
      ],
      6
    )
  );
  const steps = [
    draw({ head }),
    ...out[0].map((_, j) =>
      draw({ head, dots: out.map(o => ({ p: o[j], cls: "off" })) })
    ),
    draw({ head, off: true }),
  ];
  return sc(
    "readBytes 를 부르는데 문서에 닿지 못할 때, 경로마다 올라오는 예외가 다릅니다.",
    steps
  );
}

function scene4(): Scene {
  const head = "받은 쪽의 처리";
  const all = ROWS.map(r => r.err);
  const steps = [draw({ head, inbox: all })];
  for (let j = 1; j <= 4; j++) {
    const y = 112 + ((191 - 112) * j) / 4;
    steps.push(
      draw({
        head,
        inbox: [],
        dots: all.map((e, k) => ({
          p: [IBX(k)[0] + (9 * j) / 4, y] as Pt,
          cls: ECLS[e],
          r: 8,
        })),
      })
    );
  }
  steps.push(
    draw({ head, inbox: all, bin: 1, moved: 1 }) +
      text(95, 220, "모두 실패로 처리", "sm hot b")
  );
  return sc(
    "suspendRunCatching 은 취소 외의 모든 예외를 실패로 받아, 지금은 동작 차이가 없습니다.",
    steps
  );
}

function scene5(): Scene {
  const head = "실제 구현 테스트";
  const frame = (n: number, test: boolean, d: Pt | null, x: number) => {
    let g =
      text(16, 20, head, "h", "start") +
      rect(16, 40, 300, 190, "box", 8) +
      text(166, 60, "저장소 테스트", "sm b");
    for (let k = 0; k < FAKES; k++) {
      const px = 36 + (k % 4) * 66;
      const py = 78 + Math.floor(k / 4) * 38;
      g += rect(px, py, 56, 28, k < n ? "cmp" : "off", 5);
    }
    g += text(166, 166, "가짜 소스 " + n + " / " + FAKES, "sm hot b");
    if (test)
      g +=
        rect(36, 182, 260, 40, "cmp", 6) +
        text(166, 199, "DocumentFileSourceTest", "sm b") +
        text(166, 214, "원자 복사 · 경로 규칙", "sm mut");
    ["AndroidDocumentFileSource", "IosDocumentFileSource"].forEach((nm, i) => {
      g +=
        rect(380, 60 + i * 90, 284, 64, "off", 8) +
        text(522, 88 + i * 90, nm, "sm b") +
        text(522, 108 + i * 90, "직접 검사 없음", "sm mut");
    });
    if (x >= 0) g += text(348, 98 + x * 90, "×", "b hot");
    return g + (d ? circle(d[0], d[1], 7, "act") : "");
  };
  const steps: string[] = [frame(0, false, null, -1)];
  for (let n = 1; n <= FAKES; n++) steps.push(frame(n, false, null, -1));
  steps.push(frame(FAKES, true, null, -1));
  for (const i of [0, 1]) {
    const half = walk(
      [
        [318, 92 + i * 90],
        [344, 92 + i * 90],
      ],
      3
    );
    [...half, ...[...half].reverse()].forEach(p =>
      steps.push(frame(FAKES, true, p, -1))
    );
    steps.push(frame(FAKES, true, null, i));
  }
  return sc(
    "테스트는 가짜 소스 일곱 개와 DocumentFileSourceTest 를 쓰고, Android·iOS 구현은 직접 검사하지 않습니다.",
    steps,
    80
  );
}

export const viz: NetViz = {
  title: "LSP: 구현을 바꿔도 읽는 쪽이 같은 예외를 받는가",
  label:
    "DocumentFileSource 구현이 문서에 닿지 못할 때 던지는 예외 종류, 읽는 쪽이 모두 실패로 받는 과정, 실제 구현을 직접 검사하는 테스트가 없는 모습",
  W: 680,
  H: 270,
  scenes: () => [
    scene1(),
    sc(
      "iOS 의 경로 실패와 Android 의 null 경우는 error() 로 IllegalStateException 을 던져 계약 안입니다.",
      fly([0, 1], [], "계약을 지키는 구현", false)
    ),
    sc(
      "파일·URI 열기 실패와 권한 없음은 FileNotFoundException, SecurityException 이 그대로 올라와 계약 밖입니다.",
      fly([2, 3], ["ISE", "ISE"], "계약 밖의 예외", true)
    ),
    scene4(),
    scene5(),
  ],
};
