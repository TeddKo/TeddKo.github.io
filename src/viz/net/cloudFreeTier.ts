import {
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, dot, head, mix, mk, nb, type P } from "./cloudKit.ts";

/** 신규 계정 크레딧(달러). AWS 는 가입 시 100 에 체험 보상 최대 100 을 더한다. */
export const CREDITS = { aws: 100 + 100, azure: 200, gcp: 300 };
/** Compute Engine 무료 e2-micro 가 적용되는 리전. */
export const FREE_E2_REGIONS = ["us-west1", "us-central1", "us-east1"];
export const e2Free = (region: string) => FREE_E2_REGIONS.includes(region);

const X0 = 130;
const PX = 500 / 180;
const ROWS = [
  ["AWS $" + CREDITS.aws, 180, "계정 6개월"],
  ["Azure $" + CREDITS.azure, 30, "30일"],
  ["GCP $" + CREDITS.gcp, 90, "90일"],
] as const;

const credits = (day: number) =>
  head("신규 계정 크레딧 기한") +
  ROWS.map(([n, d, end], i) => {
    const y = 56 + i * 48;
    const w = d * PX;
    const used = Math.min(day, d) * PX;
    return (
      text(16, y + 18, n, "b", "start") +
      rect(X0, y, w, 28, "cmp", 4) +
      (used > 0 ? rect(X0, y, used, 28, "off", 4) : "") +
      text(X0 + w, y + 44, end, "sm mut") +
      (i === 0 && day >= d
        ? text(X0 + w / 2, y + 19, "계정 닫힘", "b hot")
        : "")
    );
  }).join("") +
  line(X0, 196, X0 + 500, 196, "wire faint") +
  line(X0 + day * PX, 44, X0 + day * PX, 196, "wire hot") +
  text(X0, 214, "0", "sm mut") +
  text(X0 + 180 * PX, 214, "180일", "sm mut");

const FREE = [
  ["AWS", ["월 한도 내 서비스 30개+"]],
  ["Azure", ["서비스 20개+ · 12개월", "서비스 65개+ · 상시"]],
  [
    "GCP",
    [
      "e2-micro 1대",
      "BigQuery 쿼리 1 TiB · 저장 10 GiB",
      "Cloud Run 200만 요청",
    ],
  ],
] as const;

const XS = [[394], [264, 524], [215, 392, 575]];

const free = (t: number) =>
  head("상시 무료 범위") +
  FREE.map(([n, items], r) => {
    const y = 40 + r * 62;
    const sx = lerp(128, 646, t);
    return (
      text(16, y + 28, n, "b", "start") +
      rect(130, y, 524, 46, "panel", 6) +
      (t < 1 ? dot([sx, y + 23]) : "") +
      items
        .map((it, i) => {
          const x = XS[items.length - 1][i];
          const on = sx >= x;
          const p: P = [x, y + 23];
          return chip(p, it, on ? "cmp" : "off", on ? "sm b hot" : "sm b mut");
        })
        .join("")
    );
  }).join("") +
  text(392, 224, "월 한도 안에서 무료", "sm mut");

const REG = [...FREE_E2_REGIONS, "asia-northeast3"];
const region = (t: number, bounce: number) =>
  head("GCP 무료 e2-micro") +
  REG.map((r, i) => {
    const x = 102 + i * 156;
    const seoul = !e2Free(r);
    const y = 34 + 30 * (seoul ? t * (1 - bounce) : t);
    const free_ = !seoul && t === 1;
    const bad = seoul && bounce === 1;
    return (
      rect(x - 70, 90, 140, 44, bad ? "off" : free_ ? "cmp" : "box", 6) +
      text(x, 117, r, "mono b" + (free_ ? " hot" : bad ? " mut" : "")) +
      (seoul && !bad ? text(x, 158, "서울", "sm mut") : "") +
      chip(
        [x, y],
        "e2-micro",
        bad ? "off" : "cmp",
        bad ? "sm b mut" : "sm b hot"
      ) +
      (free_ ? text(x, 158, "무료 적용", "sm b") : "") +
      (bad ? text(x, 158, "서울 · 무료 아님", "sm b hot") : "")
    );
  }).join("");

const aws = (a: number, b: number, shut: boolean) =>
  head("AWS 무료 플랜 크레딧") +
  nb(110, 56, 120, 36, "가입") +
  nb(570, 56, 140, 36, "서비스 사용") +
  line(110, 74, 190, 118, "wire faint") +
  line(570, 74, 490, 118, "wire faint") +
  rect(130, 118, 420, 30, "panel", 4) +
  rect(130, 118, 210 * a, 30, "bluebox", 4) +
  (b > 0 ? rect(340, 118, 210 * b, 30, "act", 4) : "") +
  text(235, 168, "$100", "b blue") +
  text(445, 168, "+ 최대 $100", "b hot") +
  (a > 0 && a < 1 ? dot(mix([110, 74], [190, 118], a)) : "") +
  (b > 0 && b < 1 ? dot(mix([570, 74], [490, 118], b)) : "") +
  nb(
    340,
    206,
    220,
    32,
    shut ? "계정 닫힘" : "AWS 계정",
    shut ? "off" : "box",
    shut ? "b hot" : "b"
  );

export const viz: NetViz = {
  title: "프리티어: 크레딧, 상시 무료, 리전 조건",
  label:
    "AWS, Azure, GCP 신규 계정 크레딧과 상시 무료 범위, GCP e2-micro 무료가 미국 리전에서만 적용되고 서울에서는 안 되는 조건",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      mk(
        "크레딧 기한은 Azure 30일, GCP 90일이고 AWS 는 계정이 6개월 뒤 닫힙니다.",
        [30, 60, 90, 120, 150, 180].map(credits),
        220
      ),
      mk(
        "상시 무료로 주는 범위는 클라우드마다 다릅니다.",
        tween(10, free),
        220
      ),
      mk(
        "무료 e2-micro 는 미국 세 리전에만 적용되고 서울은 빠집니다.",
        [...tween(5, t => region(t, 0)), region(1, 0.5), region(1, 1)],
        220
      ),
      mk(
        "AWS 는 $100 에 최대 $100 가 더해지고, 6개월 뒤나 소진 시 계정이 닫힙니다.",
        [
          ...tween(4, t => aws(t, 0, false)),
          ...tween(4, t => aws(1, t, false)),
          aws(1, 1, true),
        ],
        200
      ),
    ];
  },
};
