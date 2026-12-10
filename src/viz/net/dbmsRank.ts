import { along, anim, at, b, chip, hd, ph } from "./dbmsKit.ts";
import { line, rect, text, type NetViz, type Scene } from "./svg.ts";

type Row = [name: string, value: number, cls: string];

const bars = (
  head: string,
  rows: Row[],
  max: number,
  fmt: (v: number) => string,
  t: number
) => {
  let g = hd(head);
  rows.forEach(([name, v, cls], i) => {
    const y = 50 + i * 42;
    const p = ph(t, 0.04 + 0.08 * i, 0.7 + 0.04 * i);
    const w = (v / max) * 400 * p;
    g +=
      text(30, y + 16, name, "b", "start") +
      rect(150, y, 400, 22, "panel", 4) +
      rect(150, y, w, 22, cls, 4) +
      text(150 + w + 8, y + 16, fmt(v * p), "b", "start");
  });
  return g;
};

const engines = (t: number) =>
  bars(
    "DB-Engines 2026년 11월 점수",
    [
      ["Oracle", 1096.15, "bluebox"],
      ["MySQL", 823.23, "bluebox"],
      ["SQL Server", 693.53, "bluebox"],
      ["PostgreSQL", 689.69, "act"],
      ["MariaDB (13위)", 75.07, "bluebox"],
    ],
    1100,
    v => v.toFixed(2),
    t
  );

const diff = (t: number) => {
  const C = 340;
  let g = hd("DB-Engines 1년 전 대비 점수 변화") + line(C, 44, C, 232, "wire");
  (
    [
      ["Oracle", -143.63],
      ["MySQL", -42.59],
      ["PostgreSQL", 38.32],
    ] as [string, number][]
  ).forEach(([name, v], i) => {
    const y = 66 + i * 58;
    const p = ph(t, 0.05 + 0.1 * i, 0.75 + 0.05 * i);
    const w = Math.abs(v) * p;
    const val = (v < 0 ? "−" : "+") + w.toFixed(2);
    g += text(30, y + 16, name, "b", "start");
    g +=
      v < 0
        ? rect(C - w, y, w, 22, "bluebox", 4) +
          text(C - w - 8, y + 16, val, "b", "end")
        : rect(C, y, w, 22, "act", 4) +
          text(C + w + 8, y + 16, val, "b", "start");
  });
  return g;
};

const survey = (t: number) =>
  bars(
    "Stack Overflow 설문 2025 응답률",
    [
      ["PostgreSQL", 55.6, "act"],
      ["MySQL", 40.5, "bluebox"],
      ["SQLite", 37.5, "bluebox"],
      ["MariaDB", 22.5, "bluebox"],
      ["Oracle", 10.6, "bluebox"],
    ],
    60,
    v => v.toFixed(1) + "%",
    t
  );

const why = (t: number) => {
  const lane = (
    y: number,
    names: string[],
    xs: number[],
    w: number,
    title: string,
    sub: string,
    top: string,
    topW: number,
    off: number
  ) => {
    let g = "";
    let done = true;
    names.forEach((n, i) => {
      const a = 0.02 + 0.1 * i + off;
      const p = ph(t, a, a + 0.3);
      if (p < 1) {
        done = false;
        g += chip(at(p, 0, 1, xs[i], 290), y, w, n, "bluebox");
      }
    });
    g += b(300, y - 30, 150, 60, done ? "cmp" : "box", title, sub);
    if (t >= 0.62 + off) {
      const q = along(
        [
          [500, y],
          [655 - topW / 2, y],
        ],
        ph(t, 0.62 + off, 0.9 + off)
      );
      g += chip(q[0], q[1], topW, top, "act");
    }
    return g;
  };
  return (
    hd("지표가 만들어지는 방식") +
    lane(
      80,
      ["검색", "구인", "언급량"],
      [50, 120, 190],
      64,
      "DB-Engines",
      "점수",
      "Oracle 1위",
      110,
      0
    ) +
    lane(
      190,
      ["응답", "응답", "응답"],
      [50, 120, 190],
      64,
      "Stack Overflow",
      "설문",
      "PostgreSQL 1위",
      140,
      0.02
    )
  );
};

export const viz: NetViz = {
  title: "인기 지표마다 순위가 다르다",
  label:
    "DB-Engines 2026년 11월 점수와 1년 전 대비 변화, Stack Overflow Developer Survey 2025 응답률을 막대로 비교하고 두 지표가 계산되는 방식이 달라 1위가 갈리는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      anim(12, engines, "DB-Engines 점수는 Oracle, MySQL 순입니다.", 130),
      anim(
        12,
        diff,
        "1년 전과 비교하면 PostgreSQL 은 올랐고 Oracle, MySQL 은 내렸습니다.",
        130
      ),
      anim(
        12,
        survey,
        "설문에서는 PostgreSQL 이 가장 많이 쓰는 데이터베이스였습니다.",
        130
      ),
      anim(
        14,
        why,
        "점수는 검색, 구인, 언급량으로, 설문은 응답으로 계산해 1위가 갈립니다.",
        130
      ),
    ];
  },
};
