import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, dotAt, node, play, seg } from "./supaKit.ts";

const SY = 70;
const FY = 170;
const GX = 500;
const SP: [number, number][] = [
  [126, SY],
  [582, SY],
];
const FP: [number, number][] = [
  [126, FY],
  [582, FY],
];
const SC: [number, number][] = [
  [395, 104],
  [GX - 2, SY + 22],
];
const FC: [number, number][] = [
  [395, 136],
  [GX - 2, FY - 20],
];

type Opt = { s?: number; f?: number; chips?: number };

const draw = ({ s = -1, f = -1, chips = -1 }: Opt = {}) => {
  const sx = s >= 0 ? at(SP, s)[0] : -1;
  const fx = f >= 0 ? at(FP, f)[0] : -1;
  const hit = (x: number, a: number, b: number) => x >= a && x <= b;
  const gs = hit(sx, GX - 10, 700) || chips >= 0.9;
  const gf = hit(fx, GX - 10, 700) || chips >= 0.9;
  let g =
    text(16, 30, "Supabase", "h", "start") +
    text(16, 130, "Firebase", "h", "start") +
    arrow(126, SY, 218, SY) +
    arrow(370, SY, GX - 2, SY) +
    arrow(126, FY, GX - 2, FY);
  if (chips >= 0) {
    g +=
      arrow(SC[0][0], SC[0][1], SC[1][0], SC[1][1], "wire blue") +
      arrow(FC[0][0], FC[0][1], FC[1][0], FC[1][1], "wire blue") +
      dotAt(SC, seg(chips, 0, 0.9), "bluebox", 5) +
      dotAt(FC, seg(chips, 0, 0.9), "bluebox", 5);
  }
  if (s >= 0) g += dotAt(SP, s);
  if (f >= 0) g += dotAt(FP, f);
  g +=
    node(16, SY - 22, 110, 44) +
    text(71, SY + 4, "앱 SDK", "b") +
    node(220, SY - 22, 150, 44, hit(sx, 220, 370)) +
    text(295, SY - 2, "Data API", "b") +
    text(295, SY + 14, "PostgREST", "sm mut") +
    node(GX, SY - 22, 164, 44, hit(sx, GX, 700)) +
    text(582, SY + 4, "Postgres", "b") +
    node(GX, SY - 30, 14, 60, gs, 3) +
    text(GX + 7, SY - 38, "RLS 정책", "sm b") +
    node(16, FY - 22, 110, 44) +
    text(71, FY + 4, "앱 SDK", "b") +
    node(GX, FY - 22, 164, 44, hit(fx, GX, 700)) +
    text(582, FY + 4, "Firestore", "b") +
    node(GX, FY - 30, 14, 60, gf, 3) +
    text(GX + 7, FY + 44, "보안 규칙", "sm b");
  if (chips >= 0)
    g +=
      rect(250, 93, 145, 22, "bluebox") +
      text(322, 108, "Auth · Storage · Realtime", "sm inv") +
      rect(250, 125, 145, 22, "bluebox") +
      text(322, 140, "제품별 보안 규칙", "sm inv");
  return g;
};

const FX = 230;
const FW = 150;

const drawFn = (t: number) => {
  const a = seg(t, 0, 0.45);
  const b = seg(t, 0.5, 0.95);
  const lane = (y: number, label: string, node1: string, tag: string) => {
    const p: [number, number][] = [
      [GX, y],
      [FX + FW + 2, y],
    ];
    return (
      text(16, y - 40, label, "h", "start") +
      arrow(GX, y, FX + FW + 2, y) +
      text((GX + FX + FW) / 2, y - 12, tag, "sm mut") +
      (a > 0 ? dotAt(p, a) : "") +
      (b > 0 ? dotAt(p, b) : "") +
      node(GX, y - 22, 164, 44) +
      text(582, y + 4, node1, "b") +
      node(FX, y - 22, FW, 44, a >= 0.95)
    );
  };
  return (
    lane(SY, "Supabase", "Postgres", "트리거 · 웹훅") +
    text(FX + FW / 2, SY + 4, "Edge Functions", "b") +
    lane(FY, "Firebase", "Firestore", "이벤트 트리거") +
    text(FX + FW / 2, FY + 4, "Cloud Functions", "b")
  );
};

export const viz: NetViz = {
  title: "같은 요청, 판정 위치가 다르다",
  label:
    "Supabase 와 Firebase 에서 클라이언트 요청이 데이터에 닿기까지의 경로와 접근 제어 위치를 비교한 과정",
  W: 680,
  H: 264,
  scenes: () => [
    play(
      14,
      t => draw({ s: t }),
      "요청이 Data API 를 거쳐 Postgres 안의 RLS 정책에서 판정됩니다."
    ),
    play(
      14,
      t => draw({ s: 1, f: t }),
      "Firebase SDK 는 Firestore 에 바로 닿고, 보안 규칙이 요청마다 허용 여부를 판정합니다."
    ),
    play(
      12,
      t => draw({ s: 1, f: 1, chips: t }),
      "Auth, Storage, Realtime 은 Supabase 에서는 RLS 와, Firebase 에서는 제품별 보안 규칙과 맞물립니다."
    ),
    play(
      16,
      drawFn,
      "함수는 Firebase 에서는 Firestore 이벤트에 바로, Supabase 에서는 DB 트리거나 웹훅으로 걸립니다."
    ),
  ],
};
