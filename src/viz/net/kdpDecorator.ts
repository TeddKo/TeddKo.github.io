import { circle, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, chip, clamp01, sceneOf, type Pt } from "./kdpUtil.ts";

/** read() 결과가 -1 이면 세지 않는다. */
export function countReads(results: number[]): number {
  return results.filter(r => r !== -1).length;
}

export const BYTES = 2;
export const BUF = 2;

/** read() 를 reads 번 부를 때마다 버퍼가 비어 File 에 read(buf) 가 나가면 1, 버퍼에서 바로 나오면 0. */
export function fileCalls(
  bytes: number,
  reads: number,
  bufSize: number
): number[] {
  let buffered = 0;
  let left = bytes;
  return Array.from({ length: reads }, () => {
    if (buffered > 0) {
      buffered--;
      return 0;
    }
    buffered = Math.min(bufSize, left);
    left -= buffered;
    if (buffered) buffered--;
    return 1;
  });
}

const CALL = 150;
const BACK = 176;
const COL = 225;
const BUF_Y = 82;
const FILE_X = 250;
const FILE_W = 350;
const AX = 526;
const slotX = (k: number) => 265 + k * 34;
const BYTE = ["A", "B"];

const toBuffered: Pt[] = [
  [110, CALL],
  [COL, CALL],
];
const toFile: Pt[] = [
  [COL, CALL],
  [AX - 32, CALL],
];
const toSlot = (k: number): Pt[] => [
  [110, CALL],
  [COL, CALL],
  [COL, BUF_Y],
  [slotX(k), BUF_Y],
];
const fromSlot = (k: number): Pt[] => [
  [slotX(k), BUF_Y],
  [COL, BUF_Y],
  [COL, BACK],
  [110, BACK],
];
const fromFile: Pt[] = [
  [AX, BACK],
  [110, BACK],
];
const fill = (k: number): Pt[] => [
  [AX + 32, 134],
  [AX + 32, BUF_Y],
  [slotX(k), BUF_Y],
];

type Buf = (string | null)[];

function stack(count: number, buf: Buf, hl: string): string {
  return (
    rect(10, 90, 100, 90, "soft", 8) +
    text(60, 140, "호출자", "sm b") +
    rect(150, 16, 520, 206, hl === "c" ? "cmp" : "panel", 10) +
    text(162, 34, "CountingInputStream", "sm mono b", "start") +
    text(
      660,
      34,
      "bytesRead " + count,
      count ? "sm b hot" : "sm b mut",
      "end"
    ) +
    rect(190, 46, 440, 166, hl === "b" ? "cmp" : "panel", 10) +
    text(202, 64, "BufferedInputStream", "sm mono b", "start") +
    text(
      620,
      64,
      "버퍼 " + buf.filter(Boolean).length + "/" + BUF,
      "sm mut",
      "end"
    ) +
    buf
      .map(
        (v, k) =>
          rect(slotX(k) - 15, BUF_Y - 10, 30, 20, v ? "bluebox" : "soft", 4) +
          (v ? text(slotX(k), BUF_Y + 4, v, "sm b inv") : "")
      )
      .join("") +
    rect(FILE_X, 102, FILE_W, 100, hl === "f" ? "cmp" : "panel", 10) +
    text(262, 120, "FileInputStream", "sm mono b", "start") +
    rect(AX, 134, 64, 56, "box", 6) +
    text(AX + 32, 166, "a.txt", "sm mono b")
  );
}

const layer = ([x, y]: Pt) =>
  x < 150 ? "" : x < 190 ? "c" : x >= FILE_X && y >= 102 ? "f" : "b";
const callDot = (p: Pt, label: string) =>
  circle(p[0], p[1], 7, "act") + text(p[0], p[1] - 12, label, "sm b hot");
const ramp = (n: number) => Array.from({ length: n }, (_, k) => (k + 1) / n);

const call = (pts: Pt[], n: number, count: number, buf: Buf, label: string) =>
  ramp(n).map(t => {
    const p = along(pts, t);
    return stack(count, buf, layer(p)) + callDot(p, label);
  });

/** 호출이 Buffered 까지만 가는지(버퍼에서 바로) File 까지 가는지(버퍼 비어 있음) 는 fileCalls 결과로 정한다. */
const go = (toFileToo: boolean, k: number, count: number, buf: Buf) =>
  toFileToo
    ? [
        ...call(toBuffered, 3, count, buf, "read()"),
        ...call(toFile, 4, count, buf, "read(buf)"),
      ]
    : call(toSlot(k), 5, count, buf, "read()");

/** 버퍼 칸 k 의 바이트(또는 EOF 의 -1)가 호출자로 돌아가며 Counting 을 지날 때 bytesRead 가 바뀐다. */
const back = (
  pts: Pt[],
  before: number,
  after: number,
  buf: Buf,
  label: string,
  cls: string,
  tcls: string
) => [
  ...ramp(7).map(t => {
    const p = along(pts, t);
    return (
      stack(p[0] < 170 ? after : before, buf, layer(p)) +
      chip(p[0], p[1], label.length > 1 ? 40 : 28, label, cls, tcls, 20)
    );
  }),
  stack(after, buf, ""),
];

const refill = (): string[] => {
  const frames: string[] = [];
  for (let f = 0; f < 8; f++) {
    const t = [clamp01((f + 1) / 6), clamp01((f - 1) / 6)];
    const buf: Buf = t.map((v, k) => (v >= 1 ? BYTE[k] : null));
    let flying = "";
    let hl = "b";
    t.forEach((v, k) => {
      if (v <= 0 || v >= 1) return;
      const p = along(fill(k), v);
      if (k === 0) hl = layer(p);
      flying += chip(p[0], p[1], 24, BYTE[k], "bluebox", "sm b inv", 20);
    });
    frames.push(stack(0, buf, hl) + flying);
  }
  return frames;
};

export const viz: NetViz = {
  title: "겹쳐 감싼 InputStream 에서 read() 가 지나가는 길",
  label:
    "첫 read() 때 Buffered 가 File 에서 바이트를 버퍼로 채우고, 두 번째 read() 는 버퍼에서 바로 나와 Counting 의 bytesRead 가 늘어나는 과정",
  W: 680,
  H: 232,
  scenes(): Scene[] {
    const calls = fileCalls(BYTES, 3, BUF);
    const full: Buf = ["A", "B"];
    const left: Buf = [null, "B"];
    const empty: Buf = [null, null];
    const byte = (k: number, before: number, after: number, buf: Buf) =>
      back(fromSlot(k), before, after, buf, BYTE[k], "bluebox", "sm b inv");
    return [
      sceneOf(
        [...go(calls[0] === 1, 0, 0, empty), ...refill()],
        "첫 read() 는 버퍼가 비어 있어, Buffered 가 넘기기 전에 File 에서 read(buf) 로 바이트를 채웁니다."
      ),
      sceneOf(
        byte(0, 0, 1, left),
        "A 가 돌아오는 길에 Counting 이 받은 뒤 bytesRead 를 1 로 올립니다."
      ),
      sceneOf(
        [...go(calls[1] === 1, 1, 1, left), ...byte(1, 1, 2, empty)],
        "두 번째 read() 는 버퍼에서 바로 나와 File 까지 가지 않습니다."
      ),
      sceneOf(
        [
          ...go(calls[2] === 1, 0, 2, empty),
          ...back(fromFile, 2, 2, empty, "-1", "box", "sm b"),
        ],
        "버퍼가 비어 File 까지 갔다가 돌아온 -1 은 세지 않아 bytesRead 는 2 그대로입니다."
      ),
    ];
  },
};
