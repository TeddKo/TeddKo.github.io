import { circle, line, path, rect, text, type NetViz } from "./svg.ts";
import { along, ph, scene, type Pt } from "./vfcKit.ts";

const FN: Pt = [164, 160];
const PROV_Y0 = 80;
const BOX = {
  blob: { y: 40, to: [248, 66] as Pt },
  config: { y: 110, to: [248, 136] as Pt },
  market: { y: 180, to: [248, 206] as Pt },
};
const DB: Pt[] = [
  [156, 183],
  [205, 183],
  [205, 171],
  [486, 171],
  [486, PROV_Y0],
  [512, PROV_Y0],
];
const PROV = [
  { y: 60, name: "Neon" },
  { y: 130, name: "Upstash" },
  { y: 200, name: "Supabase" },
];

type St = { dots: string; blob?: boolean; key?: boolean };

const base = (s: St) => {
  let g =
    line(166, 156, 246, 68) +
    line(166, 160, 246, 136) +
    line(166, 164, 246, 204) +
    path("M156 183H205V171H486V80H512", "wire faint");
  g +=
    rect(2, 8, 458, 274, "soft", 8) + text(14, 26, "Vercel", "sm mut", "start");
  g +=
    rect(500, 8, 178, 274, "soft", 8) +
    text(512, 26, "외부 제공사", "sm mut", "start");
  g += rect(14, 110, 150, 100) + text(89, 128, "Vercel Functions", "b");
  g += rect(24, 166, 130, 34, "panel") + text(75, 187, "환경 변수", "b");
  if (s.key) g += circle(135, 183, 6, "act");
  g +=
    rect(250, BOX.blob.y, 200, 52) +
    text(438, 60, "Blob", "b", "end") +
    text(438, 78, "큰 객체", "sm mut", "end");
  g +=
    rect(250, BOX.config.y, 200, 52) +
    text(438, 130, "Global Config", "b", "end") +
    text(438, 148, "자주 읽는 설정", "sm mut", "end");
  g +=
    rect(250, BOX.market.y, 200, 52) +
    text(438, 200, "Marketplace storage", "b", "end") +
    text(438, 218, "데이터베이스", "sm mut", "end");
  g += PROV.map(
    p => rect(514, p.y, 150, 40) + text(589, p.y + 24, p.name, "b")
  ).join("");
  if (s.blob) g += circle(274, 66, 9, "bluebox");
  g += s.dots;
  g +=
    circle(190, 298, 6, "bluebox") +
    text(202, 302, "데이터", "sm mut", "start") +
    circle(280, 298, 6, "act") +
    text(292, 302, "자격 증명", "sm mut", "start");
  return g;
};

const d = (p: Pt, r = 5, cls = "bluebox") => circle(p[0], p[1], r, cls);

export const viz: NetViz = {
  title: "함수가 쓰는 저장소 세 갈래",
  label:
    "함수가 Blob, Global Config, Marketplace storage 를 쓰고 외부 제공사 자격 증명이 환경 변수로 들어오는 과정",
  W: 680,
  H: 312,
  scenes() {
    return [
      scene(
        10,
        k =>
          base({
            blob: k >= 9,
            dots:
              k <= 8
                ? d(along([FN, BOX.blob.to, [274, 66]], ph(k, 0, 8)), 9)
                : "",
          }),
        "큰 객체 하나가 함수에서 Blob 으로 옮겨 갑니다.",
        90
      ),
      scene(
        18,
        k => {
          let g = "";
          for (let i = 0; i < 4; i++) {
            const s = 3 * i;
            if (k >= s && k <= s + 5)
              g += d(along([BOX.config.to, FN], ph(k, s, s + 5)), 4);
          }
          return base({ blob: true, dots: g });
        },
        "설정 값은 작은 점으로 Global Config 에서 함수로 자주 읽혀 옵니다.",
        90
      ),
      scene(
        14,
        k =>
          base({
            blob: true,
            key: k >= 13,
            dots:
              k <= 13
                ? d(along([BOX.market.to, [156, 183]], ph(k, 0, 13)), 6, "act")
                : "",
          }),
        "Marketplace storage 쪽에서 자격 증명이 함수의 환경 변수로 들어옵니다.",
        90
      ),
      scene(
        16,
        k => {
          const p: Pt = along(DB, ph(k, 0, 14));
          return base({
            blob: true,
            key: true,
            dots: d(p, 6) + d(p, 3, "act"),
          });
        },
        "함수는 환경 변수의 자격 증명으로 외부 제공사의 데이터베이스에 연결합니다.",
        90
      ),
    ];
  },
};
