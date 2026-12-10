import { circle, rect, text, type NetViz, type Scene } from "./svg.ts";
import { dot, hold, nb, pad, route, scene, type P } from "./duiKit.ts";

const PW = 325;
const PX = [10, 345];
const TITLES = ["안정적인 key 없음", "안정적인 key 있음"];
const rowY = (r: number) => 60 + r * 42;

type Row = { id: string; y: number; op: number };
type S = {
  rows: Row[];
  ball: P | null;
  hot: number;
  note: string;
  typing: P | null;
};

const names = ["A", "B", "C"];
const base = (): S => ({
  rows: [],
  ball: null,
  hot: -1,
  note: "",
  typing: null,
});
const rowsAt = (shift: number, op: number): Row[] =>
  names.map((id, k) => ({ id, y: rowY(k + shift), op }));

function panel(i: number, s: S): string {
  const px = PX[i];
  let g =
    rect(px, 24, PW, 232, "panel", 8) + text(px + PW / 2, 44, TITLES[i], "h");
  for (let r = 0; r < 4; r++) g += rect(px + 130, rowY(r), 110, 30, "soft", 6);
  s.rows.forEach(r => {
    const cls = s.hot >= 0 && r.id === "N" ? "act" : "box";
    g += `<g opacity="${r.op}">${nb(px + 16, r.y, 90, 30, "항목 " + r.id, cls)}</g>`;
  });
  if (s.ball) g += circle(s.ball[0] + px, s.ball[1], 8, "act");
  if (s.typing) g += dot([s.typing[0] + px, s.typing[1]], "bluebox", 6);
  if (s.note) g += text(px + PW / 2, 244, s.note, "sm hot b");
  return g;
}

const draw = (a: S, b: S) => panel(0, a) + panel(1, b);

export const viz: NetViz = {
  title: "목록 맨 위에 항목이 끼어들 때 입력 상태가 어디에 남나",
  label:
    "항목 A 의 입력 상태가 있는 목록 맨 위에 N 이 끼어들면 키가 없는 쪽은 상태가 첫 줄에 남고 키가 있는 쪽은 A 를 따라 내려가는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const ballX = 185;
    const s1: S[] = [];
    for (let k = 0; k < 9; k++) {
      const rows = names.map((id, j) => ({
        id,
        y: rowY(j),
        op: Math.max(0, Math.min(1, (k - j * 2 + 1) / 3)),
      }));
      s1.push({ ...base(), rows });
    }
    const rows0 = rowsAt(0, 1);
    const hold1 = hold({ ...base(), rows: rows0 }, 5);
    s1.push(...hold1);

    const fly = route(
      [
        [290, rowY(0) + 15],
        [ballX + 14, rowY(0) + 15],
      ],
      8
    );
    const s2: S[] = [
      ...fly.map(p => ({ ...base(), rows: rows0, typing: p })),
      ...hold({ ...base(), rows: rows0, ball: [ballX, rowY(0) + 15] as P }, 9),
    ];

    const s3L: S[] = [];
    const s3R: S[] = [];
    const n = 12;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const rows: Row[] = [
        { id: "N", y: rowY(0), op: Math.max(0, (t - 0.5) * 2) },
        ...names.map((id, j) => ({ id, y: rowY(j) + 42 * t, op: 1 })),
      ];
      s3L.push({ ...base(), rows, ball: [ballX, rowY(0) + 15] });
      s3R.push({ ...base(), rows, ball: [ballX, rowY(0) + 15 + 42 * t] });
    }
    const endRows: Row[] = [
      { id: "N", y: rowY(0), op: 1 },
      ...names.map((id, j) => ({ id, y: rowY(j + 1), op: 1 })),
    ];
    const L = s3L[s3L.length - 1];
    const R = s3R[s3R.length - 1];
    const s4L: S[] = Array.from({ length: 16 }, (_, k) => ({
      ...L,
      rows: endRows,
      hot: k % 2 ? -1 : 1,
      note: "입력 상태가 N 줄에 남음",
    }));
    const s4R: S[] = hold(
      { ...R, rows: endRows, note: "입력 상태가 A 를 따라감" },
      16
    );
    const stat = (a: S[], b: S[]) => {
      const m = Math.max(a.length, b.length);
      const A = pad(a, m);
      const B = pad(b, m);
      return A.map((s, k) => draw(s, B[k]));
    };
    return [
      scene(stat(s1, s1), "항목 A, B, C 가 목록에 나타납니다."),
      scene(stat(s2, s2), "A 줄에 입력 상태가 생깁니다."),
      scene(
        stat(s3L, s3R),
        "N 이 맨 위에 끼어들어 A, B, C 가 한 줄씩 내려갑니다."
      ),
      scene(
        stat(s4L, s4R),
        "키가 없는 쪽은 입력 상태가 첫 줄에 남고, 키가 있는 쪽은 A 를 따라 내려갑니다."
      ),
    ];
  },
};
