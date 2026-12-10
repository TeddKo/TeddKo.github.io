import { along, anim, at, b, chip, dot, hd, ph } from "./dbmsKit.ts";
import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

const innodb = (t: number) => {
  const A: [number, number] = [385, 130];
  const B: [number, number] = [475, 130];
  const row: [number, number] = [190, 125];
  const u1 = ph(t, 0.02, 0.25);
  const u2 = ph(t, 0.3, 0.55);
  const ver = t >= 0.55 ? 2 : t >= 0.25 ? 1 : 0;
  const rd = ph(t, 0.6, 0.98);
  let g =
    hd("MySQL InnoDB") +
    rect(335, 75, 320, 110, "panel", 8) +
    text(350, 93, "undo log", "b", "start") +
    rect(350, 105, 70, 50, rd >= 0.73 ? "cmp" : "soft", 6) +
    rect(440, 105, 70, 50, rd >= 1 ? "cmp" : "soft", 6) +
    rect(530, 105, 70, 50, "soft", 6) +
    rect(40, 86, 200, 76, "cmp", 6) +
    text(140, 104, "클러스터드 인덱스 행", "sm mut") +
    text(140, 132, "v" + ver, "h") +
    text(140, 153, "DB_TRX_ID · DB_ROLL_PTR", "sm mono");
  if (t >= 0.55)
    g +=
      arrow(242, 125, 348, 130, "wire hot") +
      text(295, 116, "DB_ROLL_PTR", "sm hot") +
      arrow(421, 130, 439, 130, "wire hot");
  if (t > 0.02) {
    const p: [number, number] =
      t < 0.3
        ? [at(t, 0.02, 0.25, row[0], A[0]), at(t, 0.02, 0.25, row[1], A[1])]
        : [at(t, 0.3, 0.55, A[0], B[0]), at(t, 0.3, 0.55, A[1], B[1])];
    g += chip(p[0], p[1], 34, "v0", "cmp");
  }
  if (t > 0.3)
    g += chip(
      at(t, 0.3, 0.55, row[0], A[0]),
      at(t, 0.3, 0.55, row[1], A[1]),
      34,
      "v1",
      "cmp"
    );
  const r = along(
    [
      [140, 222],
      [140, 172],
      [385, 172],
      [385, 160],
      [385, 172],
      [475, 172],
      [475, 160],
    ],
    rd
  );
  g += chip(r[0], r[1], 64, "읽는 쪽", "bluebox");
  if (rd >= 1) g += text(475, 205, "v0 복원", "b hot");
  return g;
};

const UX = [385, 480, 575];

const purge = (t: number) => {
  const held = t < 0.62;
  const sweep = at(t, 0.64, 0.84, 262, 600);
  let pp: [number, number] = [262, 150];
  if (t >= 0.45 && t < 0.62)
    pp = [
      at(t < 0.54 ? ph(t, 0.45, 0.54) : 1 - ph(t, 0.54, 0.62), 0, 1, 262, 330),
      150,
    ];
  else if (t >= 0.64 && t < 0.86) pp = [sweep, 150];
  else if (t >= 0.86)
    pp = along(
      [
        [600, 150],
        [120, 150],
        [120, 128],
      ],
      ph(t, 0.86, 1)
    );
  const gone = t >= 0.97;
  let g =
    hd("MySQL InnoDB 정리") +
    rect(335, 50, 320, 150, "panel", 8) +
    text(350, 68, "undo log", "b", "start") +
    (gone
      ? rect(40, 60, 150, 56, "soft", 6)
      : b(
          40,
          60,
          150,
          56,
          t >= 0.35 ? "off" : "box",
          "행",
          t >= 0.35 ? "delete-mark" : ""
        ));
  UX.forEach((x, i) => {
    const a = 0.03 + 0.12 * i;
    if (t < a || (t >= 0.64 && sweep >= x)) return;
    const f = ph(t, a, a + 0.1);
    g += chip(at(f, 0, 1, 190, x), at(f, 0, 1, 88, 105), 70, "undo", "cmp");
  });
  if (held)
    g +=
      line(210, 232, 335, 190, "wire hot") + text(255, 205, "붙잡음", "sm hot");
  g += chip(
    130,
    235,
    170,
    held ? "오래 열린 트랜잭션" : "커밋",
    held ? "act" : "off"
  );
  g += chip(pp[0], pp[1], 66, "purge", "bluebox");
  return g;
};

const consistent = (t: number) => {
  const changed = t >= 0.15;
  const cp = ph(t, 0.2, 0.45);
  const up = ph(t, 0.5, 0.65);
  const cl = ph(t, 0.7, 0.92);
  const scn = t >= 0.65 ? 100 : 130;
  let g =
    hd("Oracle") +
    chip(340, 50, 170, "쿼리 시작 SCN 100", "bluebox") +
    b(
      30,
      80,
      150,
      100,
      changed ? "cmp" : "box",
      "데이터 블록",
      "SCN " + (changed ? 130 : 100)
    ) +
    rect(250, 70, 410, 120, "panel", 6) +
    text(290, 90, "버퍼", "b") +
    b(265, 205, 150, 50, "box", "undo segment") +
    b(500, 95, 140, 85, cl >= 1 ? "cmp" : "box", "consistent", "read clone");
  if (t > 0.2) {
    const x = cl > 0 ? at(cl, 0, 1, 340, 570) : at(cp, 0, 1, 155, 340);
    g += chip(x, 170, 64, "SCN " + scn, "cmp");
  }
  if (up > 0 && up < 1)
    g += chip(392, at(up, 0, 1, 205, 176), 40, "undo", "act");
  return g + text(660, 272, "SCN 값은 예시", "sm mut", "end");
};

const ring = (t: number) => {
  const cx = [105, 245, 385, 525];
  const path: [number, number][] = [
    [245, 70],
    [385, 70],
    [525, 70],
    [525, 52],
    [105, 52],
    [105, 70],
  ];
  const p = ph(t, 0.05, 0.75);
  const lost = p >= 1;
  let g =
    hd("Oracle 의 undo 영역") +
    line(525, 70, 525, 52, "wire dash") +
    line(525, 52, 105, 52, "wire dash") +
    arrow(105, 52, 105, 68, "wire dash") +
    text(315, 44, "순환 재사용", "sm hot");
  cx.forEach((x, i) => {
    const written =
      i === 0 ? lost : i === 1 ? t > 0.05 : p >= (i === 2 ? 0.19 : 0.38);
    g += b(
      x - 55,
      90,
      110,
      50,
      written ? "off" : i === 0 ? "cmp" : "box",
      "undo " + (i + 1),
      i === 0 ? (lost ? "덮어씀" : "필요한 값") : written ? "새 변경" : ""
    );
  });
  if (t > 0.05) g += dot(along(path, p), "act", 7);
  g += line(105, 203, 105, 142, lost ? "wire dash" : "wire hot");
  g += chip(105, 215, 140, "오래 도는 쿼리", "bluebox");
  if (t > 0.8)
    g += chip(
      390,
      215 + 20 * (1 - ph(t, 0.8, 0.9)),
      170,
      "snapshot too old",
      "act"
    );
  return g;
};

const SX = [77, 182, 287, 392, 497, 602];
const slots = (
  cls: (i: number) => string,
  sub: (i: number) => string,
  ver: (i: number) => string
) =>
  SX.map(
    (x, i) =>
      rect(x - 47, 80, 94, 60, cls(i), 6) +
      (ver(i) ? text(x, 106, ver(i), "b") : "") +
      (sub(i) ? text(x, 126, sub(i), "sm mut") : "")
  ).join("");

const heap = (t: number) => {
  const s1 = t >= 0.22;
  const s2 = t >= 0.52;
  const s3 = t >= 0.82;
  const live = s3 ? -1 : s2 ? 2 : s1 ? 1 : 0;
  const used = s2 ? 3 : s1 ? 2 : 1;
  const cls = (i: number) => (i === live ? "cmp" : i < used ? "off" : "soft");
  let g =
    hd("PostgreSQL 의 힙") +
    slots(
      cls,
      i => (i < used && i !== live ? "죽은 버전" : ""),
      i => (i < used ? "v" + (i + 1) : "")
    );
  [
    [0.02, 182],
    [0.32, 287],
    [0.62, 287],
  ].forEach(([a, x], k) => {
    const p = ph(t, a, a + 0.2);
    if (p > 0 && p < 1)
      g += chip(
        x,
        at(p, 0, 1, 45, 90),
        74,
        k === 2 ? "DELETE" : "UPDATE",
        "bluebox"
      );
  });
  return (
    g +
    text(30, 176, "힙 크기", "sm mut", "start") +
    rect(30, 185, 630, 18, "panel", 4) +
    rect(30, 185, used * 105, 18, "bluebox", 4)
  );
};

const vacuum = (t: number) => {
  const sweep = ph(t, 0.03, 0.38);
  const cx = at(sweep, 0, 1, 40, 340);
  const clean = (i: number) => i > 2 || cx > SX[i];
  const age = ph(t, 0.42, 0.74);
  const fz = ph(t, 0.78, 0.9);
  const drop = ph(t, 0.9, 1);
  const level = age * (1 - 0.92 * drop);
  let g =
    hd("PostgreSQL 의 VACUUM") +
    slots(
      i => (i > 2 ? "soft" : clean(i) ? "soft" : "off"),
      i => (i < 3 ? (clean(i) ? "재사용" : "죽은 버전") : ""),
      () => ""
    ) +
    chip(cx, 60, 84, "VACUUM", "cmp") +
    text(660, 60, "autovacuum 기본 ON", "sm mut", "end") +
    text(30, 170, "freeze 안 된 행의 나이", "sm mut", "start") +
    text(530, 170, "약 20억", "sm hot", "end") +
    rect(30, 182, 500, 22, "panel", 4) +
    rect(
      30,
      182,
      500 * level,
      22,
      age >= 1 && drop < 0.5 ? "act" : "bluebox",
      4
    ) +
    line(530, 178, 530, 208, "wire hot");
  if (fz > 0 && drop <= 0) {
    const p = along(
      [
        [330, 245],
        [500, 226],
      ],
      fz
    );
    g += chip(p[0], p[1], 70, "freeze", "cmp");
  }
  return g;
};

export const viz: NetViz = {
  title: "MVCC 이전 버전을 두는 곳은 MySQL, Oracle, PostgreSQL 이 다르다",
  label:
    "InnoDB 는 undo log 와 DB_ROLL_PTR 로, Oracle 은 undo segment 와 consistent read clone 으로, PostgreSQL 은 힙의 죽은 행 버전과 VACUUM 과 freeze 로 이전 버전을 다루는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      anim(11, innodb, "InnoDB 는 변경 전 값을 undo log 에 남깁니다."),
      anim(
        11,
        purge,
        "오래 열린 트랜잭션이 끝나야 purge 가 undo 와 delete-mark 행을 치웁니다."
      ),
      anim(11, consistent, "Oracle 은 undo 로 쿼리 시작 시점을 복원합니다."),
      anim(11, ring, "덮어써진 undo 를 찾으면 snapshot too old 입니다."),
      anim(11, heap, "PostgreSQL 은 이전 행 버전을 힙에 남깁니다."),
      anim(
        11,
        vacuum,
        "VACUUM 이 죽은 버전을 회수하고 약 20억 트랜잭션마다 오래된 행을 freeze 합니다."
      ),
    ];
  },
};
