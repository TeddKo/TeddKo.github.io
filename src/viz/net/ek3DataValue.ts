import { lerp, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, dot, head, scene, seg } from "./ek3Scene.ts";

type Row = { k: string; v?: string; off?: boolean; hot?: boolean };

const AX = 50;
const BX = 410;
const CY = 40;
const rowY = (i: number) => CY + 40 + i * 30 + 13;

const card = (x: number, title: string, rows: Row[], cls = "box") => {
  let g =
    rect(x, CY, 200, 46 + rows.length * 30, cls, 8) +
    text(x + 100, CY + 22, title, "h");
  rows.forEach((r, i) => {
    const y = rowY(i);
    g +=
      rect(x + 8, y - 13, 184, 26, r.off ? "soft" : "panel", 6) +
      text(x + 18, y + 4, r.k, "sm mut", "start");
    if (r.v !== undefined)
      g += text(
        x + 182,
        y + 4,
        r.v,
        r.off ? "sm mut" : r.hot ? "sm b hot" : "sm b",
        "end"
      );
  });
  return g;
};

const PLAYER: Row[] = [
  { k: "id", v: "0" },
  { k: "name", v: "Gecko" },
  { k: "points", v: "9999" },
];

const wire = (y: number, u: number, cls = "wire hot") =>
  u > 0
    ? `<line x1="${AX + 200}" y1="${y}" x2="${AX + 200 + 160 * u}" y2="${y}" class="${cls}" />`
    : "";

const ident = (t: number) => {
  const u = seg(t, 0, 0.85);
  const go = u < 0.55 ? seg(u, 0, 0.55) : 1 - seg(u, 0.55, 0.9);
  const y = CY + 22;
  return (
    head("일반 클래스의 ==") +
    card(AX, "a  @1", PLAYER) +
    card(BX, "b  @2", PLAYER) +
    line(AX + 200, y, BX, y, "wire faint") +
    (u < 1
      ? chip(lerp(268, 312, go), y, 40, 24, "@1", "act", "sm b inv") +
        chip(lerp(392, 348, go), y, 40, 24, "@2", "bluebox", "sm b inv")
      : "") +
    (u >= 1 ? chip(330, 200, 70, 28, "다름", "off", "b") : "")
  );
};

const fields = (t: number) => {
  let g =
    head("data class 의 ==") + card(AX, "a", PLAYER) + card(BX, "b", PLAYER);
  let done = true;
  PLAYER.forEach((_, i) => {
    const u = seg(t, i * 0.25, i * 0.25 + 0.25);
    g += wire(rowY(i), u);
    if (u > 0 && u < 1) g += dot([AX + 200 + 160 * u, rowY(i)]);
    if (u >= 1) g += text(330, rowY(i) - 6, "=", "h hot");
    else done = false;
  });
  return (
    g +
    (done && t >= 0.85 ? chip(330, 200, 70, 28, "같음", "cmp", "b hot") : "")
  );
};

const USER: Row[] = [
  { k: "id", v: "0" },
  { k: "name", v: "Gecko" },
];

const body = (t: number) => {
  const rows = (v: string): Row[] => [...USER, { k: "lastSeen", v, off: true }];
  let g =
    head("주 생성자 밖 프로퍼티") +
    card(AX, "a", rows("0")) +
    card(BX, "b", rows("5"));
  USER.forEach((_, i) => {
    const u = seg(t, i * 0.22, i * 0.22 + 0.22);
    g += wire(rowY(i), u);
    if (u > 0 && u < 1) g += dot([AX + 200 + 160 * u, rowY(i)]);
    if (u >= 1) g += text(330, rowY(i) - 6, "=", "h hot");
  });
  const hop = seg(t, 0.5, 0.7);
  if (hop > 0 && hop < 1)
    g += dot(
      at(
        [
          [330, rowY(1)],
          [330, rowY(2)],
        ],
        hop
      )
    );
  if (hop >= 1)
    g += dot([330, rowY(2)], "off") + text(330, rowY(2) - 10, "제외", "sm mut");
  return g + (t >= 0.85 ? chip(330, 200, 70, 28, "같음", "cmp", "b hot") : "");
};

const copy = (t: number) => {
  const u = [seg(t, 0, 0.3), seg(t, 0.6, 0.95), seg(t, 0.3, 0.6)];
  const rows: Row[] = PLAYER.map((r, i) => ({
    k: r.k,
    v: u[i] >= 1 ? (i === 1 ? "Thor" : r.v) : undefined,
    hot: i === 1,
  }));
  let g =
    head("copy(name = Thor)") +
    card(AX, "player", PLAYER) +
    card(BX, "thor", rows);
  [0, 2].forEach(i => {
    if (u[i] > 0 && u[i] < 1)
      g += dot(
        at(
          [
            [AX + 200, rowY(i)],
            [BX, rowY(i)],
          ],
          u[i]
        )
      );
  });
  if (u[1] < 1)
    g += chip(
      ...at(
        [
          [330, 206],
          [330, rowY(1)],
          [BX + 110, rowY(1)],
        ],
        u[1]
      ),
      110,
      26,
      "name = Thor",
      "act",
      "sm b inv"
    );
  return g;
};

const VARS = ["id", "points", "name"];
const split = (t: number) => {
  const k = Math.min(2, Math.floor(t * 3));
  const u = seg(t, k / 3, (k + 1) / 3);
  let g = head("구조 분해 (id, points, name)") + card(AX, "player", PLAYER);
  VARS.forEach((n, i) => {
    const y = rowY(i);
    const done = i < k || (i === k && u >= 1);
    g +=
      text(360, y - 8, "component" + (i + 1), "sm mut") +
      `<line x1="${AX + 200}" y1="${y}" x2="500" y2="${y}" class="wire faint" />` +
      rect(500, y - 13, 120, 26, done ? "cmp" : "box", 6) +
      text(510, y + 4, n, "sm mut", "start") +
      (done ? text(610, y + 4, PLAYER[i].v ?? "", "sm b hot", "end") : "") +
      (done && n !== PLAYER[i].k
        ? text(672, y + 4, "경고", "sm b hot", "end")
        : "");
  });
  if (u < 1)
    g += dot(
      at(
        [
          [AX + 200, rowY(k)],
          [500, rowY(k)],
        ],
        u
      )
    );
  return g;
};

export const viz: NetViz = {
  title: "data class 가 만들어 주는 비교, 복사, 구조 분해",
  label:
    "data class 의 equals 가 주 생성자 프로퍼티를 비교하고 copy 가 값을 옮기고 구조 분해가 위치 순서로 꺼내는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    return [
      scene(
        "일반 클래스의 기본 equals 는 === 처럼 동작해 값이 같아도 서로 다른 객체입니다.",
        8,
        ident
      ),
      scene(
        "data 를 붙이면 equals 가 주 생성자 프로퍼티를 하나씩 비교해 같다고 판단합니다.",
        12,
        fields
      ),
      scene(
        "주 생성자 밖 프로퍼티는 비교에서 빠져 값이 달라도 같은 객체로 봅니다.",
        12,
        body
      ),
      scene(
        "copy 는 주 생성자 프로퍼티를 새 객체로 옮기되 이름 붙인 인자만 바꿉니다.",
        12,
        copy
      ),
      scene(
        "구조 분해는 이름이 아니라 componentN 위치 순서대로 값을 꺼내 이름이 어긋나면 경고가 뜹니다.",
        10,
        split
      ),
    ];
  },
};
