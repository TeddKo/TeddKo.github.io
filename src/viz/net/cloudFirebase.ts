import {
  arrow,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, dot, head, mix, mk, nb, type P } from "./cloudKit.ts";

const FB: P = [130, 120];
const GC: P = [530, 120];

const create = (t: number) =>
  head("Firebase 프로젝트 생성") +
  arrow(FB[0] + 95, FB[1], GC[0] - 105, GC[1], "wire faint") +
  text(330, 104, "뒤에서 생성", "sm mut") +
  (t > 0 && t < 1
    ? dot(mix([FB[0] + 95, FB[1]], [GC[0] - 105, GC[1]], t))
    : "") +
  nb(FB[0], FB[1], 190, 44, "Firebase 프로젝트", "cmp") +
  nb(
    GC[0],
    GC[1],
    210,
    44,
    "Google Cloud 프로젝트",
    t === 1 ? "cmp" : "off",
    t === 1 ? "b" : "b mut"
  );

const SHARED = ["IAM 권한", "결제", "고유 식별자"];
const share = (t: number) =>
  head("둘이 공유하는 것") +
  SHARED.map(
    (_, i) =>
      line(340, 60 + i * 60, 90, 120, "wire faint") +
      line(340, 60 + i * 60, 590, 120, "wire faint")
  ).join("") +
  (t < 1
    ? SHARED.flatMap((_, i) => [
        dot(mix([340, 60 + i * 60], [130, 120], t), "bluebox"),
        dot(mix([340, 60 + i * 60], [550, 120], t), "bluebox"),
      ]).join("")
    : "") +
  nb(70, 120, 110, 44, "Firebase") +
  nb(610, 120, 110, 44, "Google Cloud") +
  SHARED.map((s, i) => chip([340, 60 + i * 60], s)).join("");

const remove = (a: number, b: number) =>
  head("프로젝트 삭제") +
  line(FB[0] + 95, FB[1], GC[0] - 105, GC[1], "wire dash") +
  (a > 0 && a < 1 ? dot([FB[0], lerp(40, 98, a)], "act", 8) : "") +
  (b > 0 && b < 1
    ? dot(mix([FB[0] + 95, FB[1]], [GC[0] - 105, GC[1]], b))
    : "") +
  nb(
    FB[0],
    FB[1],
    190,
    44,
    "Firebase 프로젝트",
    a === 1 ? "off" : "cmp",
    a === 1 ? "b mut" : "b"
  ) +
  nb(
    GC[0],
    GC[1],
    210,
    44,
    "Google Cloud 프로젝트",
    b === 1 ? "off" : "cmp",
    b === 1 ? "b mut" : "b"
  );

const grow = (t: number, c: number) => {
  const src: P[] = [
    [110, 100],
    [110, 160],
  ];
  const bq: P = [400, 100];
  return (
    head("같은 프로젝트 안에서 확장") +
    rect(20, 40, 640, 170, "panel", 8) +
    line(180, 100, 330, 100, "wire faint") +
    line(180, 160, 330, 110, "wire faint") +
    (t > 0 && t < 1
      ? [mix([180, 100], [330, 100], t), mix([180, 160], [330, 108], t)]
          .map(p => dot(p))
          .join("")
      : "") +
    nb(110, 100, 130, 36, "Firestore") +
    nb(110, 160, 130, 36, "Cloud Storage") +
    nb(bq[0], bq[1], 130, 36, "BigQuery", t === 1 ? "cmp" : "box") +
    text(400, 132, "분석", "sm mut") +
    nb(
      580,
      160,
      130,
      36,
      "Cloud Run",
      c === 1 ? "cmp" : "off",
      c === 1 ? "b hot" : "b mut"
    ) +
    (c > 0 && c < 1 ? chip([580, lerp(70, 140, c)], "백엔드") : "") +
    (c === 1 ? chip([580, 122], "백엔드") : "")
  );
};

const APP_Y = 108;
const LANE: P[] = [
  [70, 122],
  [70, 190],
  [590, 190],
  [590, 160],
];

const route = (
  key: P | null,
  keyCls: string,
  dotP: P | null,
  backendOn: boolean,
  note: string
) =>
  head("앱에서 클라우드 리소스로") +
  arrow(120, APP_Y, 240, APP_Y, "wire faint") +
  arrow(370, APP_Y, 510, APP_Y, "wire faint") +
  line(70, 140, 70, 190, "wire dash") +
  line(70, 190, 590, 190, "wire dash") +
  line(590, 190, 590, 140, "wire dash") +
  (dotP ? dot(dotP) : "") +
  rect(20, 76, 100, 64, "box", 6) +
  text(70, 96, "앱", "b") +
  rect(240, 76, 130, 64, backendOn ? "cmp" : "box", 6) +
  text(305, 96, "백엔드 API", "b") +
  rect(510, 76, 160, 64, "box", 6) +
  text(590, 96, "클라우드 리소스", "b") +
  (key
    ? chip(key, "키", keyCls, keyCls === "act" ? "sm b inv" : "sm b hot")
    : "") +
  text(340, 218, note, "sm b hot");

const directFrames = (): string[] =>
  moveAlong(LANE, 8, (x, y) =>
    route([x, y], y > 140 ? "act" : "cmp", null, false, "직접 접근 · 앱에 키")
  );

const apiFrames = (): string[] => {
  const note = "백엔드 API · 키는 서버에";
  const key: P = [305, 122];
  return [
    ...tween(3, t =>
      route(key, "cmp", mix([125, APP_Y], [238, APP_Y], t), false, note)
    ),
    route(key, "cmp", null, true, note),
    ...tween(3, t =>
      route(key, "cmp", mix([372, APP_Y], [508, APP_Y], t), true, note)
    ),
    route(key, "cmp", null, true, note),
  ];
};

export const viz: NetViz = {
  title: "Firebase 프로젝트는 Google Cloud 프로젝트입니다",
  label:
    "Firebase 프로젝트가 Google Cloud 프로젝트와 IAM 권한, 결제, 고유 식별자를 공유하고 같은 프로젝트 안에서 BigQuery 와 Cloud Run 으로 확장되며, 앱이 클라우드에 붙을 때는 백엔드 API 를 한 겹 두는 구조",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      mk(
        "Firebase 프로젝트를 만들면 Google Cloud 프로젝트가 함께 생깁니다.",
        tween(5, create),
        150
      ),
      mk(
        "IAM 권한, 결제, 고유 식별자가 두 쪽에 똑같이 걸립니다.",
        tween(5, share),
        150
      ),
      mk(
        "한쪽을 지우면 다른 쪽도 지워집니다.",
        [...tween(2, t => remove(t, 0)), ...tween(3, t => remove(1, t))],
        160
      ),
      mk(
        "데이터는 BigQuery 로, 백엔드는 Cloud Run 으로 넓어집니다.",
        [...tween(4, t => grow(t, 0)), ...tween(3, t => grow(1, t))],
        150
      ),
      mk(
        "앱에 키를 두고 직접 붙는 길보다 백엔드 API 를 한 겹 두는 길이 키 관리와 권한 설계에서 덜 위험합니다.",
        [...directFrames(), ...apiFrames()],
        140
      ),
    ];
  },
};
