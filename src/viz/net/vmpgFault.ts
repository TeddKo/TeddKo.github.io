import { moveAlong, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, hold, type Chip } from "./vmpgKit.ts";

export const PAGES = 4;
export const FRAMES = 3;

type Pte = { valid: boolean; frame: number | null };
type St = {
  pt: Pte[];
  fr: (number | null)[];
  disk: number[];
  proc: "run" | "wait" | "dead";
  os: boolean;
  row: number;
  hlFr: number;
  mark: number;
  flag: string;
  chips: Chip[];
};

const RY = (i: number) => 136 + 26 * i;
const FY = (f: number) => 134 + 38 * f;
const DY = (p: number) => 152 + 27 * p;

const START: St = {
  pt: [
    { valid: true, frame: 0 },
    { valid: true, frame: 1 },
    { valid: false, frame: null },
    { valid: false, frame: null },
  ],
  fr: [0, 1, null],
  disk: [2, 3],
  proc: "run",
  os: false,
  row: -1,
  hlFr: -1,
  mark: -1,
  flag: "",
  chips: [],
};

const PILL = {
  run: ["act", "실행", "mono sm b inv"],
  wait: ["off", "대기", "sm b mut"],
  dead: ["box", "종료", "sm b"],
} as const;

function draw(s: Partial<St>): string {
  const st = { ...START, ...s };
  const [pk, pl, pc] = PILL[st.proc];
  let g =
    rect(20, 110, 90, 80, st.proc === "dead" ? "off" : "box", 8) +
    text(65, 130, "프로세스", "b") +
    rect(20, 206, 90, 40, st.flag ? "cmp" : "panel", 8) +
    text(32, 231, "TLB", "h", "start") +
    (st.flag ? text(66, 231, st.flag, "b mut", "start") : "") +
    rect(35, 146, 60, 24, pk, 6) +
    text(65, 162, pl, pc) +
    rect(190, 16, 150, 40, st.os ? "cmp" : "panel", 8) +
    text(265, 41, "OS 핸들러", "h") +
    rect(190, 100, 150, 150, "panel", 8) +
    text(265, 116, "페이지 테이블", "h") +
    text(220, 129, "페이지", "sm mut") +
    text(264, 129, "valid", "sm mut") +
    text(309, 129, "프레임", "sm mut") +
    rect(420, 100, 100, 150, "panel", 8) +
    text(470, 116, "물리 메모리", "h") +
    rect(570, 100, 90, 150, "panel", 8) +
    text(615, 116, "디스크", "h");
  st.pt.forEach((e, i) => {
    const y = RY(i);
    if (st.row === i) g += rect(194, y - 2, 142, 26, "cmp", 6);
    g +=
      rect(200, y, 40, 22, "box", 4) +
      text(220, y + 15, "P" + i, "mono sm b") +
      rect(244, y, 40, 22, e.valid ? "box" : "off", 4) +
      text(
        264,
        y + 15,
        e.valid ? 1 : 0,
        "mono sm b" + (e.valid ? "" : " mut")
      ) +
      rect(288, y, 42, 22, e.valid ? "box" : "off", 4) +
      text(
        309,
        y + 15,
        e.frame === null ? "-" : "F" + e.frame,
        "mono sm b" + (e.valid ? "" : " mut")
      );
  });
  st.fr.forEach((p, f) => {
    g +=
      rect(
        430,
        FY(f),
        80,
        30,
        st.hlFr === f ? "cmp" : p === null ? "soft" : "box",
        5
      ) +
      text(442, FY(f) + 19, "F" + f, "mono sm mut", "start") +
      (p === null ? "" : text(490, FY(f) + 19, "P" + p, "mono sm b"));
  });
  if (st.mark >= 0) g += text(470, FY(st.mark) - 4, "교체 대상", "sm hot b");
  return (
    g +
    st.disk
      .map(p => chip({ x: 615, y: DY(p), w: 40, label: "P" + p }))
      .join("") +
    st.chips.map(chip).join("")
  );
}

const acc = (x: number, y: number, label: string): Chip => ({
  x,
  y,
  w: 40,
  label,
  tag: "접근",
});
const pg = (x: number, y: number, p: number, tag?: string): Chip => ({
  x,
  y,
  w: 36,
  label: "P" + p,
  kind: "act",
  tag,
});
const fy = (f: number) => FY(f) + 15;
const ry = (i: number) => RY(i) + 11;
const PROC: [number, number] = [130, 150];

const withPte = (pt: Pte[], i: number, e: Pte) =>
  pt.map((x, k) => (k === i ? e : x));

export const viz: NetViz = {
  title: "페이지 폴트가 처리되는 과정",
  label:
    "TLB miss 뒤 페이지 테이블에서 valid 가 0 인 페이지를 접근하면 OS 가 페이지를 읽어 오고 교체하며, 잘못된 접근은 SIGSEGV 로 끝나는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const S = (steps: string[], caption: string) =>
      scenes.push({ svg: steps[steps.length - 1], steps, stepMs: 80, caption });

    const trap = (
      page: number,
      base: Partial<St>,
      from: [number, number] = PROC
    ): string[] => [
      ...moveAlong([from, [170, ry(page)]], 4, (x, y) =>
        draw({ ...base, chips: [acc(x, y, "P" + page)] })
      ),
      ...hold(
        2,
        draw({ ...base, row: page, chips: [acc(170, ry(page), "P" + page)] })
      ),
      ...moveAlong(
        [
          [170, ry(page)],
          [170, 36],
        ],
        5,
        (x, y) => draw({ ...base, row: page, chips: [acc(x, y, "P" + page)] })
      ),
    ];
    const atOs = (page: number, base: Partial<St>) =>
      draw({
        ...base,
        os: true,
        proc: "wait",
        row: page,
        chips: [acc(170, 36, "P" + page)],
      });

    const TLB_AT: [number, number] = [65, 226];
    const miss = { flag: "miss" };
    const s1 = [
      ...hold(2, draw({})),
      ...moveAlong([PROC, TLB_AT], 4, (x, y) =>
        draw({ chips: [acc(x, y, "P2")] })
      ),
      ...hold(2, draw({ ...miss, chips: [acc(65, 226, "P2")] })),
      ...trap(2, miss, TLB_AT),
      ...hold(3, atOs(2, miss)),
    ];
    S(
      s1,
      "TLB miss 로 페이지 테이블에 간 접근이 valid 0 을 만나 OS 핸들러로 넘어갑니다."
    );

    const ptA = withPte(START.pt, 2, { valid: true, frame: 2 });
    const frA = [0, 1, 2];
    const s2: string[] = [];
    const w2 = { proc: "wait" as const, os: true, row: 2 };
    s2.push(...hold(1, atOs(2, {})));
    s2.push(
      ...moveAlong(
        [
          [615, DY(2)],
          [476, fy(2)],
        ],
        6,
        (x, y) =>
          draw({ ...w2, disk: [3], chips: [acc(170, 36, "P2"), pg(x, y, 2)] })
      )
    );
    s2.push(
      ...hold(
        2,
        draw({
          ...w2,
          disk: [3],
          fr: frA,
          hlFr: 2,
          chips: [acc(170, 36, "P2")],
        })
      )
    );
    s2.push(
      ...hold(2, draw({ disk: [3], fr: frA, pt: ptA, row: 2, proc: "run" }))
    );
    s2.push(
      ...moveAlong([PROC, [170, ry(2)]], 4, (x, y) =>
        draw({ disk: [3], fr: frA, pt: ptA, row: 2, chips: [acc(x, y, "P2")] })
      )
    );
    s2.push(
      ...moveAlong(
        [
          [170, ry(2)],
          [360, ry(2)],
          [400, fy(2)],
        ],
        5,
        (x, y) =>
          draw({
            disk: [3],
            fr: frA,
            pt: ptA,
            row: 2,
            chips: [acc(x, y, "P2")],
          })
      )
    );
    s2.push(
      ...hold(
        3,
        draw({
          disk: [3],
          fr: frA,
          pt: ptA,
          hlFr: 2,
          chips: [acc(400, fy(2), "P2")],
        })
      )
    );
    S(s2, "빈 프레임에 페이지를 읽어 오면 명령어를 다시 실행합니다.");

    const full = { pt: ptA, fr: frA, disk: [3] };
    const ptB = withPte(withPte(ptA, 0, { valid: false, frame: null }), 3, {
      valid: true,
      frame: 0,
    });
    const s3: string[] = [];
    s3.push(
      ...moveAlong([PROC, [170, ry(3)], [170, 36]], 8, (x, y) =>
        draw({ ...full, row: y > 60 ? 3 : -1, chips: [acc(x, y, "P3")] })
      )
    );
    const w3 = { ...full, os: true, proc: "wait" as const, row: 3 };
    s3.push(...hold(3, draw({ ...w3, mark: 0, chips: [acc(170, 36, "P3")] })));
    s3.push(
      ...moveAlong(
        [
          [476, fy(0)],
          [615, DY(0)],
        ],
        5,
        (x, y) =>
          draw({
            ...w3,
            fr: [null, 1, 2],
            chips: [
              acc(170, 36, "P3"),
              {
                x,
                y,
                w: 40,
                label: "P0",
                tag: x > 540 && x < 600 ? undefined : "수정됨",
              },
            ],
          })
      )
    );
    s3.push(
      ...hold(
        1,
        draw({
          ...w3,
          fr: [null, 1, 2],
          pt: withPte(ptA, 0, { valid: false, frame: null }),
          disk: [0, 3],
          chips: [acc(170, 36, "P3")],
        })
      )
    );
    s3.push(
      ...moveAlong(
        [
          [615, DY(3)],
          [476, fy(0)],
        ],
        6,
        (x, y) =>
          draw({
            ...w3,
            fr: [null, 1, 2],
            pt: withPte(ptA, 0, { valid: false, frame: null }),
            disk: [0],
            chips: [acc(170, 36, "P3"), pg(x, y, 3)],
          })
      )
    );
    s3.push(
      ...hold(
        3,
        draw({
          pt: ptB,
          fr: [3, 1, 2],
          disk: [0],
          hlFr: 0,
          row: 3,
          proc: "run",
        })
      )
    );
    S(s3, "빈 프레임이 없으면 교체 대상을 내보내고 읽어 옵니다.");

    const after = { pt: ptB, fr: [3, 1, 2], disk: [0] };
    const s4: string[] = [];
    s4.push(
      ...moveAlong([PROC, [170, 243]], 4, (x, y) =>
        draw({ ...after, chips: [acc(x, y, "P9")] })
      )
    );
    s4.push(...hold(2, draw({ ...after, chips: [acc(170, 243, "P9")] })));
    s4.push(
      ...moveAlong(
        [
          [170, 243],
          [170, 36],
        ],
        5,
        (x, y) => draw({ ...after, chips: [acc(x, y, "P9")] })
      )
    );
    s4.push(
      ...hold(2, draw({ ...after, os: true, chips: [acc(170, 36, "P9")] }))
    );
    const sig = (x: number, y: number): Chip => ({
      x,
      y,
      w: 70,
      label: "SIGSEGV",
      kind: "cmp",
    });
    s4.push(
      ...moveAlong(
        [
          [170, 36],
          [65, 36],
          [65, 94],
        ],
        5,
        (x, y) => draw({ ...after, os: true, chips: [sig(x, y)] })
      )
    );
    s4.push(...hold(5, draw({ ...after, proc: "dead", chips: [sig(65, 94)] })));
    S(s4, "매핑이 없는 주소는 SIGSEGV 로 프로세스가 종료됩니다.");
    return scenes;
  },
};
