import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, chip, sceneOf, type Pt } from "./kdpUtil.ts";

export type Slot = "url" | "method" | "headers" | "timeoutMs";
export const SLOTS: Slot[] = ["url", "method", "headers", "timeoutMs"];

/** build() 가 headers 를 복사하면 이후 추가가 요청에 닿지 않고, 같은 맵을 그대로 두면 닿는다. */
export function sim() {
  const map = ["Accept"];
  const copied = [...map];
  const shared = map;
  map.push("추가");
  return { copied: copied.length, shared: shared.length };
}

const BX = 150;
const RX = 440;
const RY = (i: number) => 72 + i * 42;
const CELL = 128;
const CARD = 140;
const LABELS = ["url", "method", "headers", "timeoutMs"];

type Board = {
  vals: (string | null)[];
  hot: number;
  card: number;
  fly?: { x: number; y: number; label: string }[];
  copyMark?: boolean;
};

/** 이름표는 날아가는 칩 위에 그려 가려지지 않게 한다. */
function board(s: Board, chips = ""): string {
  let g =
    rect(10, 30, 120, 190, "panel", 8) +
    text(70, 52, "호출자", "h") +
    rect(BX, 30, 250, 190, "panel", 8) +
    text(BX + 125, 52, "Builder", "h") +
    rect(RX, 30, 230, 190, "panel", 8) +
    text(RX + 115, 52, "HttpRequest", "h");
  let labels = "";
  SLOTS.forEach((n, i) => {
    const y = RY(i);
    labels += text(BX + 10, y + 4, LABELS[i], "sm mono mut", "start");
    const v = s.vals[i];
    g += rect(BX + 100, y - 14, CELL, 28, i === s.hot ? "cmp" : "soft", 6);
    if (v !== null) g += text(BX + 100 + CELL / 2, y + 4, v, "sm b");
    labels += text(RX + 156, y + 4, LABELS[i], "sm mono mut", "start");
    g += rect(RX + 8, y - 14, CARD, 28, i < s.card ? "bluebox" : "soft", 6);
  });
  if (s.copyMark) labels += text(420, RY(2) - 18, "복사", "sm hot b");
  return g + chips + labels;
}

const cardText = (vals: string[], k: number) =>
  vals
    .slice(0, k)
    .map((v, i) => text(RX + 8 + CARD / 2, RY(i) + 4, v, "sm b inv"))
    .join("");

const cellC = (i: number): Pt => [BX + 100 + CELL / 2, RY(i)];
const cardC = (i: number): Pt => [RX + 8 + CARD / 2, RY(i)];

const mapBox = (
  x: number,
  y: number,
  n: number,
  label: string,
  cls = "panel"
) =>
  rect(x, y, 110, 70, cls, 8) +
  text(x + 55, y - 8, label, "sm b") +
  Array.from({ length: n }, (_, i) =>
    rect(x + 10 + i * 30, y + 22, 24, 26, "bluebox", 4)
  ).join("");

const token = (pts: Pt[], t: number | null, label: string, cls: string) => {
  if (t === null) return "";
  const [x, y] = along(pts, t);
  return chip(x, y, 56, label, cls, "sm b inv");
};

const caller = (y: number, h: number, label: string) =>
  rect(10, y, 110, h, "soft", 8) + text(65, y + h / 2 + 4, label, "sm b");

const sharedMap = (n: number, p: number | null) =>
  text(340, 20, "기본 인자 버전", "h") +
  caller(90, 60, "호출자 변수") +
  rect(560, 90, 110, 60, "soft", 8) +
  text(615, 124, "request.headers", "sm b") +
  arrow(120, 120, 285, 150, "wire hot") +
  arrow(560, 120, 395, 150, "wire hot") +
  mapBox(285, 150, n, "MutableMap", n > 1 ? "cmp" : "panel") +
  token(
    [
      [65, 150],
      [340, 185],
    ],
    p,
    "추가",
    "act"
  );

const copyMap = (n: number, m: number, p: number | null, q: number | null) =>
  text(340, 20, "Builder 의 복사", "h") +
  caller(90, 60, "호출자") +
  arrow(120, 120, 150, 150, "wire") +
  mapBox(150, 150, n, "Builder 의 map") +
  mapBox(450, 150, m, "request.headers") +
  token(
    [
      [65, 150],
      [205, 185],
    ],
    p,
    "추가",
    "act"
  ) +
  token(
    [
      [225, 185],
      [505, 185],
    ],
    q,
    "복사",
    "bluebox"
  );

const ramp = (n: number) => Array.from({ length: n }, (_, k) => (k + 1) / n);

export const viz: NetViz = {
  title: "Builder 로 HttpRequest 를 만드는 과정",
  label:
    "호출 체인이 Builder 의 값을 채우고 build() 가 불변 HttpRequest 를 만드는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    const URL = "https://example.com";
    const r = sim();
    const v0 = [null, "GET", "{ }", "10000"];
    const v1 = [URL, "GET", "{ }", "10000"];
    const v2 = [URL, "POST", "{ }", "10000"];
    const v3 = [URL, "POST", "Accept", "10000"];
    const fly = (
      slot: number,
      label: string,
      w: number,
      before: (string | null)[],
      after: (string | null)[]
    ) =>
      ramp(5).map(t => {
        if (t === 1) return board({ vals: after, hot: slot, card: 0 });
        const [x, y] = along(
          [[70, RY(slot) + 21], [BX + 100, RY(slot) + 21], cellC(slot)],
          t
        );
        return board(
          { vals: before, hot: -1, card: 0 },
          chip(x, y, w, label, "act", "sm b inv")
        );
      });
    const build = ramp(7).map(t => {
      if (t === 1)
        return (
          board({ vals: v3, hot: -1, card: 4, copyMark: true }) +
          cardText(v3, 4)
        );
      let chips = "";
      for (let i = 0; i < 4; i++) {
        const [x, y] = along([cellC(i), cardC(i)], t);
        chips += chip(
          x,
          y,
          i === 0 ? 124 : 64,
          v3[i] as string,
          i === 2 ? "act" : "bluebox",
          "sm b inv"
        );
      }
      return board({ vals: v3, hot: -1, card: 0, copyMark: true }, chips);
    });
    return [
      sceneOf(
        [...fly(0, URL, 124, v0, v1), ...fly(1, "POST", 58, v1, v2)],
        "url 로 Builder 를 만들고 method 값이 GET 에서 POST 로 바뀝니다."
      ),
      sceneOf(
        fly(2, "Accept", 64, v2, v3),
        "header 호출이 headers 항목을 채웁니다."
      ),
      sceneOf(
        build,
        "build() 가 값을 HttpRequest 로 옮기며 headers 는 복사합니다."
      ),
      sceneOf(
        [
          ...ramp(4).map(t => sharedMap(1, t === 1 ? null : t)),
          sharedMap(r.shared, null),
          sharedMap(r.shared, null),
        ],
        "기본 인자 버전에 호출자가 MutableMap 을 넘기면 맵을 바꿀 때 request 도 함께 바뀝니다."
      ),
      sceneOf(
        [
          ...ramp(4).map(t => copyMap(1, 0, null, t === 1 ? null : t)),
          copyMap(1, r.copied, null, null),
          ...ramp(4).map(t =>
            copyMap(t === 1 ? r.shared : 1, r.copied, t === 1 ? null : t, null)
          ),
          copyMap(r.shared, r.copied, null, null),
        ],
        "복사해 두면 이후 맵에 항목이 늘어도 request.headers 는 그대로입니다."
      ),
    ];
  },
};
