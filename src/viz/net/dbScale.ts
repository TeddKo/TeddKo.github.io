import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

export const N = 3;
/** 숫자 키는 나머지, 문자열 키는 글자 코드 합의 나머지로 파티션을 정한다. */
export const partition = (key: string | number, n = N): number =>
  typeof key === "number"
    ? key % n
    : [...key].reduce((s, c) => s + c.charCodeAt(0), 0) % n;
/** 요청 키 목록이 파티션마다 몇 건씩 가는지. */
export const load = (keys: (string | number)[], n = N): number[] => {
  const c = Array<number>(n).fill(0);
  keys.forEach(k => c[partition(k, n)]++);
  return c;
};
export const REQ_CUSTOMER = Array.from({ length: 12 }, (_, i) => i + 1);
export const REQ_DATE = Array<string>(12).fill("11-09");
/** 파티션 키로 묻는 질의는 파티션 1개, 그 밖의 질의는 보조 인덱스가 없으면 전부 본다. */
export const touched = (byKey: boolean, n = N) => (byKey ? 1 : n);

const SX = [70, 290, 510];
const NAME = ["샤드 1", "샤드 2", "샤드 3"];

const clients = (w: boolean, r: boolean) =>
  (r ? rect(30, 70, 90, 32, "box") + text(75, 91, "읽기", "b") : "") +
  (w ? rect(30, 170, 90, 32, "box") + text(75, 191, "쓰기", "b") : "");

const server = (
  x: number,
  y: number,
  w: number,
  h: number,
  a: string,
  b = "",
  cls = "box"
) =>
  rect(x, y, w, h, cls, 8) +
  text(
    x + w / 2,
    y + h / 2 - (b ? 2 : -5),
    a,
    "b" + (cls === "cmp" ? " hot" : "")
  ) +
  (b ? text(x + w / 2, y + h / 2 + 16, b, "sm mut") : "");

const single = (big: boolean) =>
  clients(true, true) +
  (big
    ? server(260, 50, 220, 170, "DB 서버", "CPU·메모리·디스크 증설", "cmp")
    : server(300, 100, 140, 80, "DB 서버", "읽기 + 쓰기")) +
  arrow(120, 90, big ? 258 : 298, big ? 110 : 125, "wire blue") +
  arrow(120, 186, big ? 258 : 298, big ? 170 : 160, "wire hot");

const replicas = () =>
  clients(true, true) +
  server(250, 170, 140, 64, "기본 서버", "쓰기 담당") +
  server(470, 50, 170, 52, "읽기 복제본 1") +
  server(470, 130, 170, 52, "읽기 복제본 2") +
  arrow(120, 88, 468, 72, "wire blue") +
  arrow(120, 96, 468, 150, "wire blue") +
  arrow(120, 194, 248, 200, "wire hot") +
  arrow(390, 190, 468, 112, "wire dash") +
  arrow(390, 200, 468, 160, "wire dash") +
  text(430, 252, "점선: 기본 서버가 복제본으로 데이터를 복제", "sm mut");

const shards = (hot: number[], note: string) => {
  let g = rect(290, 20, 100, 32, "box") + text(340, 41, "쓰기", "b");
  SX.forEach((x, i) => {
    const on = hot.includes(i);
    g +=
      server(
        x,
        140,
        100,
        60,
        NAME[i],
        "ID % " + N + " = " + i,
        on ? "cmp" : "box"
      ) + arrow(340, 54, x + 50, 138, on ? "wire hot" : "wire dash");
  });
  return g + text(340, 244, note, "b hot");
};

const bars = (head: string, loads: number[]) => {
  let g =
    text(16, 24, head, "h", "start") +
    text(
      664,
      24,
      "요청 " + loads.reduce((a, b) => a + b, 0) + "건",
      "sm mut",
      "end"
    );
  const hi = Math.max(...loads);
  SX.forEach((x, i) => {
    const h = loads[i] * 12;
    g +=
      (h
        ? rect(
            x + 20,
            190 - h,
            60,
            h,
            loads[i] === hi && hi > N + 1 ? "cmp" : "box",
            3
          )
        : "") +
      text(
        x + 50,
        182 - h,
        loads[i],
        "b" + (loads[i] === hi && hi > N + 1 ? " hot" : "")
      ) +
      rect(x, 196, 100, 40, "panel", 8) +
      text(x + 50, 221, "파티션 " + (i + 1), "b");
  });
  return g;
};

const query = () => {
  let g =
    rect(16, 60, 170, 32, "cmp") + text(101, 81, "파티션 키로 조회", "b hot");
  g +=
    rect(16, 150, 170, 32, "box") + text(101, 171, "다른 속성으로 조회", "b");
  for (let i = 0; i < N; i++) {
    const y = 30 + i * 80;
    const hit = i === partition(7);
    g +=
      rect(420, y, 220, 52, hit ? "cmp" : "box", 8) +
      text(530, y + 31, "파티션 " + (i + 1), "b" + (hit ? " hot" : ""));
    g += arrow(188, 160, 418, y + 26, "wire blue");
    if (hit) g += arrow(188, 76, 418, y + 22, "wire hot");
  }
  return (
    g +
    text(
      101,
      220,
      "접근 파티션 " + touched(true) + "개 / " + touched(false) + "개",
      "sm mut"
    )
  );
};

export const viz: NetViz = {
  title: "수직 확장에서 샤딩, 파티션 키까지",
  label:
    "관계형은 수직 확장, 읽기 복제본, 샤딩으로 늘리고 NoSQL 은 파티션 키로 나누며 키가 쏠리면 핫스팟이 생기는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const even = load(REQ_CUSTOMER);
    const skew = load(REQ_DATE);
    return [
      {
        svg: single(false),
        caption:
          "관계형은 서버 한 대에서 시작합니다. 읽기와 쓰기가 모두 한 곳으로 갑니다.",
      },
      {
        svg: single(true),
        caption:
          "한계에 닿으면 먼저 서버 사양을 키웁니다(수직 확장). 구조는 그대로입니다.",
      },
      {
        svg: replicas(),
        caption:
          "읽기는 읽기 전용 복제본으로 나눕니다. 쓰기는 여전히 기본 서버 하나가 받습니다.",
      },
      {
        svg: shards([], "키로 데이터를 나눠 서버마다 쓰기를 받습니다"),
        caption:
          "쓰기가 한계에 닿으면 샤딩합니다. 샤드마다 서로 다른 키 묶음을 맡습니다.",
      },
      {
        svg: shards([0, 2], "한 트랜잭션이 샤드 1·3 을 가로지릅니다"),
        caption:
          "비용은 샤드를 가로지르는 조인과 트랜잭션입니다. 이를 직접 책임져야 합니다.",
      },
      {
        svg: bars("파티션 키 = 고객 ID", even),
        caption:
          "NoSQL 은 파티셔닝을 모델에 넣습니다. 키가 분산되면 요청도 고르게 나뉩니다.",
      },
      {
        svg: bars("파티션 키 = 주문일(11-09)", skew),
        caption:
          "키를 잘못 잡으면 요청이 한 파티션에 쏠립니다(핫스팟). 다른 파티션은 놀고 한 곳만 바쁩니다.",
      },
      {
        svg: query(),
        caption:
          "대가는 질의의 자유입니다. 파티션 키로 묻는 질의는 파티션 1개, 그 밖의 질의는 보조 인덱스가 없으면 전부 봅니다.",
      },
    ];
  },
};
