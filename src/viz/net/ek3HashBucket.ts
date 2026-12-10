import { rect, text, line, type NetViz, type Scene } from "./svg.ts";
import { at, chip, dot, head, scene, seg, type Pt } from "./ek3Scene.ts";

export const BUCKETS = 4;
/** 예시용 해시: 숫자를 버킷 수로 나눈 나머지가 버킷 번호. */
export const bucket = (h: number) => ((h % BUCKETS) + BUCKETS) % BUCKETS;

const BY = (i: number) => 55 + i * 50;
type Ent = { l: string; cls?: string; tc?: string };

const board = (h: string, ents: Ent[][], num: number | null) => {
  let g =
    head(h) +
    rect(190, 112, 100, 36, "box", 6) +
    text(240, 135, "hashCode", "b");
  for (let i = 0; i < BUCKETS; i++) {
    g += line(290, 130, 430, BY(i), "wire faint");
    g +=
      rect(430, BY(i) - 19, 240, 38, "panel", 6) +
      text(442, BY(i) + 4, "버킷 " + i, "sm mut", "start");
    ents[i].forEach(
      (e, j) =>
        (g += chip(
          530 + j * 40,
          BY(i),
          34,
          22,
          e.l,
          e.cls ?? "box",
          e.tc ?? "sm b"
        ))
    );
  }
  if (num !== null) g += text(240, 104, num, "h hot");
  return g;
};

const empty = (): Ent[][] => [[], [], [], []];
const K0: Pt = [92, 130];
const path = (b: number): Pt[] => [K0, [240, 118], [430, BY(b)]];
const key = (label: string, cls = "box", tc = "b") =>
  chip(60, 130, 64, 34, label, cls, tc) + line(92, 130, 190, 130, "wire faint");
/** hashCode 상자 안(이름표 위)에서는 점을 감춘다. */
const hdot = (p: Pt, cls = "act") =>
  p[0] > 185 && p[0] < 295 ? "" : dot(p, cls);

const put = (t: number) => {
  const u = seg(t, 0, 0.85);
  const ents = empty();
  if (u >= 1) ents[2] = [{ l: "K", cls: "act", tc: "sm b inv" }];
  return (
    board("put(K)", ents, u > 0.35 ? bucket(2) : null) +
    key("K v=2") +
    (u < 1 ? hdot(at(path(2), u)) : "")
  );
};

const get = (t: number) => {
  const u = seg(t, 0, 0.85);
  const ents = empty();
  ents[2] = [
    { l: "K", cls: u >= 1 ? "cmp" : "box", tc: u >= 1 ? "sm b hot" : "sm b" },
  ];
  return (
    board("get(K)", ents, u > 0.35 ? bucket(2) : null) +
    key("K v=2") +
    (u >= 1 ? text(240, 176, "찾음", "h hot") : hdot(at(path(2), u), "bluebox"))
  );
};

const loose = (t: number) => {
  const u = seg(t, 0, 0.85);
  const ents = empty();
  ents[2] = [{ l: "K" }];
  return (
    board("equals 만 정의", ents, u > 0.35 ? 1 : null) +
    key("K' v=2") +
    text(60, 160, "equals 로 K 와 같음", "sm mut") +
    (u >= 1 ? text(240, 176, "없음", "h hot") : hdot(at(path(1), u), "bluebox"))
  );
};

const mutate = (t: number) => {
  const m = seg(t, 0, 0.25);
  const u = seg(t, 0.3, 1);
  const ents = empty();
  ents[2] = [{ l: "K" }];
  const changed = m >= 0.6;
  return (
    board("키 값 변경 후 get(K)", ents, u > 0.35 ? bucket(3) : null) +
    key(
      changed ? "K v=3" : "K v=2",
      changed ? "act" : "box",
      changed ? "b inv" : "b"
    ) +
    (changed ? text(60, 160, "값 변경", "sm b hot") : "") +
    (u >= 1
      ? text(240, 176, "없음", "h hot")
      : u > 0
        ? hdot(at(path(3), u), "bluebox")
        : "")
  );
};

const fixed = (t: number) => {
  const k = Math.min(3, Math.floor(t * 4));
  const u = seg(t, k / 4, (k + 1) / 4);
  const ents = empty();
  for (let j = 0; j < 4; j++)
    if (j < k || (j === k && u >= 1))
      ents[0].push({ l: "K" + (j + 1), cls: "act", tc: "sm b inv" });
  let g = board("항상 0 을 돌려주는 hashCode", ents, 0);
  for (let j = 0; j < 4; j++) g += chip(40, BY(j), 40, 28, "K" + (j + 1));
  if (u < 1)
    g += hdot(
      at(
        [
          [62, BY(k)],
          [240, 118],
          [430, BY(0)],
        ],
        u
      )
    );
  return g + (k >= 2 ? text(240, 176, "한 버킷에 몰림", "sm b hot") : "");
};

export const viz: NetViz = {
  title: "hashCode 가 버킷을 정하는 과정",
  label:
    "해시 값이 버킷을 정하고 equals 와 hashCode 가 어긋나거나 키 값이 바뀌거나 상수를 돌려주면 탐색이 어긋나는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      scene(
        "해시 값(예시)이 버킷을 정하고 원소는 그 버킷에 들어갑니다.",
        10,
        put
      ),
      scene(
        "같은 객체는 같은 숫자를 받아 다른 버킷을 뒤지지 않고 곧장 찾아갑니다.",
        8,
        get
      ),
      scene(
        "equals 만 맞추고 hashCode 를 맞추지 않으면 같은 값도 다른 버킷으로 갈 수 있어 찾지 못할 수 있습니다.",
        10,
        loose
      ),
      scene(
        "저장한 뒤 키의 값이 바뀌면 해시가 달라져 엉뚱한 버킷을 보게 됩니다.",
        12,
        mutate
      ),
      scene(
        "항상 같은 숫자를 돌려주면 모든 원소가 한 버킷에 몰려 해시 테이블이 의미를 잃습니다.",
        14,
        fixed
      ),
    ];
  },
};
