import { along, anim, b, chip, dot, hd, ph } from "./dbmsKit.ts";
import { line, rect, text, type NetViz, type Scene } from "./svg.ts";

const UY = [70, 130, 190];

const postgres = (t: number) => {
  const dots = UY.map((y, i) => {
    const a = 0.02 + 0.08 * i;
    const p = ph(t, a, a + 0.7);
    return {
      p,
      on: t > a,
      pos: along(
        [
          [154, 130],
          [405, 130],
          [556, y],
        ],
        p
      ),
    };
  });
  let g = hd("PostgreSQL") + line(154, 130, 275, 130, "wire faint");
  UY.forEach(y => (g += line(405, 130, 556, y, "wire faint")));
  dots.forEach(d => d.on && (g += dot(d.pos)));
  g +=
    b(24, 95, 130, 70, "cmp", "PGDG", "커뮤니티") +
    b(275, 95, 130, 70, "box", "PostgreSQL", "PostgreSQL License");
  UY.forEach(
    (y, i) =>
      (g += b(560, y - 18, 90, 36, dots[i].p >= 1 ? "cmp" : "box", "사용자"))
  );
  return g + text(340, 232, "저작권 고지만 유지", "sm hot");
};

const mysql = (t: number) => {
  const gpl = [0, 1, 2].map(i => {
    const a = 0.03 + 0.1 * i;
    return { on: t > a, p: ph(t, a, a + 0.4) };
  });
  const com = [0, 1].map(i => {
    const a = 0.25 + 0.1 * i;
    return { on: t > a, p: ph(t, a, a + 0.4) };
  });
  const cp = ph(t, 0.68, 0.95);
  let g =
    hd("MySQL 이중 라이선스") +
    line(192, 125, 478, 80, "wire faint") +
    line(192, 145, 478, 190, "wire faint");
  gpl.forEach(
    d =>
      d.on &&
      (g += dot(
        along(
          [
            [192, 125],
            [478, 80],
          ],
          d.p
        ),
        "bluebox"
      ))
  );
  com.forEach(
    d =>
      d.on &&
      (g += dot(
        along(
          [
            [192, 145],
            [478, 190],
          ],
          d.p
        ),
        "bluebox"
      ))
  );
  if (t > 0.68) {
    const [x, y] = along(
      [
        [478, 190],
        [230, 150],
      ],
      cp
    );
    g += dot([x, y], "act", 9) + text(x, y + 4, "$", "b inv");
  }
  g +=
    b(40, 100, 150, 70, "box", "MySQL", "소유: Oracle") +
    b(480, 50, 160, 60, gpl[2].p >= 1 ? "cmp" : "box", "GPLv2", "오픈소스") +
    b(
      480,
      160,
      160,
      60,
      com[1].p >= 1 ? "cmp" : "box",
      "상용 라이선스",
      "OEM · ISV"
    );
  return g;
};

const mariadb = (t: number) => {
  const path: [number, number][] = [
    [110, 120],
    [110, 190],
    [298, 190],
  ];
  const code = [0, 1, 2].map(i => {
    const a = 0.02 + 0.12 * i;
    return { on: t > a, p: ph(t, a, a + 0.45) };
  });
  const sup = [0, 1, 2].map(i => {
    const a = 0.45 + 0.1 * i;
    return { on: t > a, p: ph(t, a, a + 0.3) };
  });
  let g =
    hd("MariaDB") +
    line(110, 120, 110, 190, "wire dash") +
    line(110, 190, 298, 190, "wire dash");
  code.forEach(d => d.on && (g += dot(along(path, d.p))));
  sup.forEach(
    d =>
      d.on &&
      (g += dot(
        along(
          [
            [518, 190],
            [452, 190],
          ],
          d.p
        ),
        "bluebox"
      ))
  );
  return (
    g +
    b(40, 60, 140, 60, "box", "MySQL") +
    b(
      300,
      160,
      150,
      60,
      code[2].p >= 1 ? "cmp" : "box",
      "MariaDB",
      "GPL 계열"
    ) +
    b(520, 160, 130, 60, "box", "MariaDB", "Foundation") +
    text(122, 160, "포크", "b hot", "start") +
    (t > 0.45 ? text(485, 210, "개발 지원", "sm hot") : "")
  );
};

const free = (t: number) => {
  const m = ph(t, 0, 0.25);
  const fill = ph(t, 0.1, 0.65);
  const edge = 350 + 290 * fill;
  const bounce = ph(t, 0.65, 0.8);
  let g = hd("Oracle AI Database Free");
  [
    ["CPU", 62, 126, "2코어"],
    ["RAM", 112, 126, "2GB"],
    ["인스턴스", 162, 60, "호스트당 1개"],
  ].forEach(([l, y, w, v]) => {
    g +=
      text(30, +y + 15, l as string, "b", "start") +
      rect(110, +y, +w * m, 20, "bluebox", 4) +
      (m >= 1 ? text(250, +y + 15, v as string, "b", "start") : "");
  });
  g +=
    text(350, 100, "사용자 데이터", "b", "start") +
    rect(350, 110, 290, 24, "panel", 4) +
    rect(350, 110, 290 * fill, 24, fill >= 1 ? "act" : "bluebox", 4) +
    line(640, 100, 640, 146, "wire hot") +
    text(640, 162, "12GB", "b hot", "end");
  if (fill > 0 && fill < 1) g += dot([edge, 122], "act", 5);
  if (bounce > 0 && bounce < 1)
    g += dot([640 + 24 * Math.sin(Math.PI * bounce), 122], "act", 5);
  if (t > 0.8)
    g += chip(
      495,
      190 - 12 * Math.sin(Math.PI * ph(t, 0.8, 1)),
      110,
      "ORA-12954"
    );
  return g;
};

const enterprise = (t: number) => {
  let g = hd("Enterprise Edition");
  ["CPU", "RAM", "데이터"].forEach((l, i) => {
    const y = 80 + i * 60;
    const p = ph(t, 0.05 + 0.12 * i, 0.65 + 0.12 * i);
    g +=
      text(30, y + 4, l, "b", "start") +
      rect(110, y - 12, 530, 24, "panel", 4) +
      rect(110, y - 12, 530 * p, 24, "bluebox", 4) +
      line(216, y - 18, 216, y + 18, "wire hot dash") +
      text(216, y - 22, ["2코어", "2GB", "12GB"][i], "sm hot") +
      (p >= 1 ? text(640, y - 22, "제한 없음", "sm b", "end") : "");
  });
  return g + text(216, 262, "Free 한도", "sm hot");
};

export const viz: NetViz = {
  title: "네 제품은 소유자와 라이선스가 다르다",
  label:
    "PostgreSQL 커뮤니티 코드가 사용자에게, MySQL 이 GPLv2 와 상용 라이선스로 갈라지고, MariaDB 가 포크되며, Oracle Free 가 12GB 에서 막히고 Enterprise 는 코어, 메모리, 데이터 제한이 없다",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      anim(11, postgres, "커뮤니티가 만든 코드를 고지만 지키면 씁니다."),
      anim(11, mysql, "오픈소스는 GPLv2, OEM·ISV 내장 판매는 상용입니다."),
      anim(11, mariadb, "MariaDB 는 MySQL 에서 갈라진 포크입니다."),
      anim(11, free, "사용자 데이터가 12GB 한도에 닿으면 막힙니다."),
      anim(
        11,
        enterprise,
        "Enterprise Edition 은 코어, 메모리, 데이터 제한이 없습니다."
      ),
    ];
  },
};
