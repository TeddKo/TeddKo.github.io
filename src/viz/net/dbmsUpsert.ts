import { along, anim, at, chip, hd, ph } from "./dbmsKit.ts";
import { rect, text, type NetViz, type Scene } from "./svg.ts";

type Row = { l: string; c: string | number; cls: string };

const table = (hdr: string, rows: Row[]) =>
  text(660, 272, "값은 예시", "sm mut", "end") +
  text(372, 70, hdr, "sm mut", "start") +
  text(628, 70, "login_count", "sm mut", "end") +
  rows
    .map(
      (r, i) =>
        rect(330, 80 + i * 44, 310, 34, r.cls, 6) +
        text(372, 102 + i * 44, r.l, "b mono", "start") +
        text(628, 102 + i * 44, r.c, "b", "end")
    )
    .join("");

const stmt = (s: string, on: boolean) =>
  rect(20, 200, 250, 40, on ? "cmp" : "box", 6) + text(145, 225, s, "b mono");

const mysql = (t: number) => {
  const p = ph(t, 0.05, 0.45);
  const hit = t >= 0.45;
  let g =
    hd("MySQL") +
    table(hit ? "id (PRIMARY KEY) 중복" : "id (PRIMARY KEY)", [
      { l: "id=1", c: t >= 0.55 ? 2 : 1, cls: hit ? "cmp" : "box" },
      { l: "id=2", c: 3, cls: "box" },
    ]) +
    stmt("ON DUPLICATE KEY UPDATE", hit);
  if (!hit) g += chip(at(p, 0, 1, 80, 295), 97, 90, "id=1 · +1", "bluebox");
  return g;
};

const multi = (t: number) => {
  const p = ph(t, 0.05, 0.45);
  const hit = t >= 0.45;
  let g =
    hd("MySQL 유니크 키가 둘") +
    table("id · email 이 각각 유니크", [
      { l: "id 1 · email a", c: t >= 0.6 ? 2 : 1, cls: hit ? "cmp" : "box" },
      { l: "id 2 · email b", c: 3, cls: hit ? "cmp" : "box" },
    ]) +
    stmt("ON DUPLICATE KEY UPDATE", hit);
  if (!hit)
    g += chip(
      at(p, 0, 1, 90, 275),
      at(p, 0, 1, 119, 119),
      130,
      "id 1 · email b",
      "bluebox"
    );
  if (t >= 0.6) g += text(160, 170, "한 행만 갱신", "b hot");
  return g;
};

const pg = (t: number) => {
  const p = ph(t, 0.05, 0.45);
  const hit = t >= 0.45;
  const e = ph(t, 0.5, 0.78);
  let g =
    hd("PostgreSQL") +
    table("", [
      { l: "id=1", c: t >= 0.8 ? 2 : 1, cls: hit ? "cmp" : "box" },
      { l: "id=2", c: 3, cls: "box" },
    ]) +
    chip(400, 62, 120, "충돌 대상 (id)", hit ? "cmp" : "box") +
    stmt("ON CONFLICT (id) DO UPDATE", hit);
  if (t < 0.8)
    g += chip(
      hit ? at(e, 0, 1, 295, 575) : at(p, 0, 1, 80, 295),
      97,
      90,
      hit ? "EXCLUDED" : "id=1 · +1",
      "bluebox"
    );
  return g;
};

const merge = (t: number) => {
  const a = ph(t, 0.05, 0.4);
  const c = ph(t, 0.4, 0.75);
  const ins = t >= 0.78;
  let g =
    hd("Oracle MERGE") +
    text(80, 66, "USING 소스", "sm mut") +
    table("INTO 대상", [
      {
        l: "id=1",
        c: t >= 0.45 ? 2 : 1,
        cls: t >= 0.4 && t < 0.6 ? "cmp" : "box",
      },
      { l: "id=3", c: 5, cls: "box" },
      ins ? { l: "id=2", c: 1, cls: "cmp" } : { l: "", c: "", cls: "soft" },
    ]) +
    stmt("MERGE · ON (t.id = s.id)", t >= 0.4) +
    text(200, 80, "MATCHED", "sm hot") +
    text(200, 164, "NOT MATCHED", "sm hot");
  if (a < 1) g += chip(at(a, 0, 1, 80, 310), 97, 60, "id=1", "bluebox");
  if (c > 0 && c < 1)
    g += chip(at(c, 0, 1, 80, 310), 185, 60, "id=2", "bluebox");
  if (c <= 0) g += chip(80, 185, 60, "id=2", "bluebox");
  return g;
};

const twice = (t: number) => {
  const a = ph(t, 0.05, 0.4);
  const bp = t < 0.7 ? ph(t, 0.35, 0.65) : 1 - ph(t, 0.7, 0.85);
  let g =
    hd("Oracle MERGE 같은 행 두 번") +
    table("INTO 대상", [
      {
        l: "id=1",
        c: t >= 0.42 && t < 0.7 ? 2 : 1,
        cls: t >= 0.4 ? "cmp" : "box",
      },
      { l: "id=3", c: 5, cls: "box" },
    ]) +
    stmt("MERGE · ON (t.id = s.id)", t >= 0.4);
  if (a < 1) g += chip(at(a, 0, 1, 80, 305), 97, 70, "id=1 · +1", "bluebox");
  if (t < 0.85) {
    const p = along(
      [
        [80, 150],
        [305, 105],
      ],
      bp
    );
    g += chip(p[0], p[1], 70, "id=1 · +1", "bluebox");
  }
  if (t >= 0.7) g += chip(170, 165, 170, "한 행 두 번 갱신 불가", "act");
  return g;
};

export const viz: NetViz = {
  title: "같은 upsert 도 MySQL, PostgreSQL, Oracle 은 충돌 판정이 다르다",
  label:
    "MySQL 은 유니크 키 중복, PostgreSQL 은 지정한 충돌 대상과 EXCLUDED, Oracle 은 MERGE 의 조인 조건으로 충돌한 행을 처리하는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      anim(11, mysql, "MySQL 은 유니크 키 중복으로 판정합니다."),
      anim(11, multi, "유니크 키가 여럿이면 한 행만 갱신합니다."),
      anim(11, pg, "PostgreSQL 은 충돌 대상을 지정합니다."),
      anim(11, merge, "Oracle 은 조인 조건으로 갱신과 삽입을 나눕니다."),
      anim(
        11,
        twice,
        "MERGE 는 한 문장에서 같은 행을 두 번 갱신하지 못합니다."
      ),
    ];
  },
};
