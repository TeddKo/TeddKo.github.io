import { line, rect, text, type NetViz } from "./svg.ts";
import { chip, fly, film } from "./authMotion.ts";

const SY = 70;
const JY = 224;
const CS: [number, number] = [140, 270];
const SS: [number, number] = [430, 530];

type Held = [string, string];
type Lane = {
  rec?: string;
  held?: Held[];
  count: number;
  mark?: string;
  gauge?: number;
};

function lane(cy: number, y0: number, title: string, store: string, p: Lane) {
  let g =
    rect(4, y0, 672, 146, "panel", 8) +
    text(14, y0 + 20, title, "b", "start") +
    line(110, cy, 300, cy, "wire faint") +
    line(400, cy, 560, cy, "wire faint") +
    rect(20, cy - 24, 90, 48, "box") +
    text(65, cy + 4, title === "세션" ? "브라우저" : "앱", "b") +
    rect(300, cy - 24, 100, 48, "box") +
    text(350, cy + 4, "서버", "b") +
    rect(560, cy - 24, 100, 48, p.rec ? "cmp" : "panel") +
    text(610, cy - 6, store, "sm") +
    text(610, cy + 14, p.rec ?? "", "mono sm hot") +
    text(610, cy + 42, "조회 " + p.count, "sm b " + (p.count ? "hot" : "mut"));
  (p.held ?? []).forEach(
    ([l, c], i) => (g += chip(65, cy + 38 + i * 20, l, c))
  );
  if (p.mark) g += text(350, cy + 42, p.mark, "mono sm hot");
  if (p.gauge !== undefined)
    g +=
      rect(300, cy + 52, 100, 7, "panel", 3) +
      (p.gauge > 0.02
        ? rect(300, cy + 52, 100 * p.gauge, 7, "bluebox", 3)
        : "") +
      text(292, cy + 59, "exp", "sm mut", "end");
  return g;
}

const REC = "7f3a";
const SID: Held = ["sid", "bluebox"];
const AT: Held = ["access", "bluebox"];
const RT: Held = ["refresh", "bluebox"];
const up = (y: number): [number, number][] => [
  [CS[0], y],
  [CS[1], y],
];
const down = (y: number): [number, number][] => [
  [CS[1], y],
  [CS[0], y],
];
const toStore = (y: number): [number, number][] => [
  [SS[0], y],
  [SS[1], y],
];
const fromStore = (y: number): [number, number][] => [
  [SS[1], y],
  [SS[0], y],
];

export const viz: NetViz = {
  title: "세션은 저장소를 조회하고, JWT 는 서명을 검증한다",
  label:
    "세션 방식의 로그인과 쿠키 요청, JWT 방식의 로그인과 Bearer 요청, 만료 후 refresh token 갱신의 흐름 비교",
  W: 680,
  H: 304,
  scenes() {
    const S = (p: Lane) => lane(SY, 4, "세션", "세션 저장소", p);
    const J = (p: Lane) => lane(JY, 154, "JWT", "refresh 저장소", p);
    const CHECK = "서명·exp·aud 확인";
    return [
      film(
        12,
        "로그인하면 세션은 저장소에 기록하고 ID 만 내려주고, JWT 는 서명한 토큰을 내려줍니다.",
        t =>
          S({
            rec: t >= 0.5 ? REC : undefined,
            held: t >= 0.85 ? [SID] : [],
            count: 0,
          }) +
          J({
            rec: t >= 0.5 ? "R1" : undefined,
            held: [...(t >= 0.8 ? [AT] : []), ...(t >= 0.9 ? [RT] : [])],
            count: 0,
            mark: t > 0.25 && t < 0.8 ? "서명" : undefined,
          }) +
          fly(t, 0, 0.25, up(SY), "로그인") +
          fly(t, 0.25, 0.5, toStore(SY), "기록") +
          fly(t, 0.5, 0.85, down(SY), "sid", "bluebox") +
          fly(t, 0, 0.25, up(JY), "로그인") +
          fly(t, 0.25, 0.5, toStore(JY), "기록") +
          fly(t, 0.4, 0.8, down(JY - 10), "access", "bluebox") +
          fly(t, 0.5, 0.9, down(JY + 10), "refresh", "bluebox")
      ),
      film(
        15,
        "요청 세 번에 세션은 저장소를 세 번 읽고, JWT 는 서버에서 서명과 exp, aud 만 확인합니다.",
        t => {
          const k = Math.min(2, Math.floor(t * 3 - 1e-9));
          const u = t * 3 - k;
          return (
            S({ rec: REC, held: [SID], count: k + (u >= 0.51 ? 1 : 0) }) +
            J({
              rec: "R1",
              held: [AT, RT],
              count: 0,
              mark: u > 0.27 && u < 0.6 ? CHECK : undefined,
            }) +
            fly(u, 0, 0.27, up(SY), "sid") +
            fly(u, 0.27, 0.51, toStore(SY), "조회") +
            fly(u, 0.51, 0.75, fromStore(SY), "user", "bluebox") +
            fly(u, 0.75, 1, down(SY), "200", "bluebox") +
            fly(u, 0, 0.27, up(JY), "access") +
            fly(u, 0.6, 0.87, down(JY), "200", "bluebox")
          );
        }
      ),
      film(
        16,
        "access token 이 만료되면 401 을 받고, 저장소에서 확인한 refresh token 으로 새 access token 을 받습니다.",
        t => {
          const gauge =
            t < 0.2 ? 0.7 * (1 - t / 0.2) : t < 0.8 ? 0 : (t - 0.8) / 0.2;
          const at: Held = ["access", t >= 0.2 && t < 0.9 ? "off" : "bluebox"];
          return (
            S({ rec: REC, held: [SID], count: 3 }) +
            J({
              rec: "R1",
              held: [at, RT],
              count: t >= 0.66 ? 1 : 0,
              gauge,
              mark: t > 0.2 && t < 0.45 ? "exp 지남" : undefined,
            }) +
            fly(t, 0.2, 0.33, up(JY), "access") +
            fly(t, 0.33, 0.45, down(JY), "401", "off") +
            fly(t, 0.45, 0.57, up(JY), "refresh") +
            fly(t, 0.57, 0.66, toStore(JY), "조회") +
            fly(t, 0.66, 0.74, fromStore(JY), "확인", "bluebox") +
            fly(t, 0.76, 0.9, down(JY), "access", "bluebox")
          );
        }
      ),
      film(
        22,
        "저장소에서 레코드를 지우면 세션은 바로 거부되고, JWT 는 access token 의 exp 가 남은 동안 통과하다 exp 뒤 refresh 에서 막힙니다.",
        t => {
          const gone = t >= 0.08;
          const gauge =
            t < 0.12 ? 0.7 : t < 0.7 ? 0.7 * (1 - (t - 0.12) / 0.58) : 0;
          const at: Held = ["access", t >= 0.7 ? "off" : "bluebox"];
          return (
            S({
              rec: gone ? "삭제됨" : REC,
              held: [SID],
              count: 3 + (t >= 0.38 ? 1 : 0),
            }) +
            J({
              rec: gone ? "삭제됨" : "R1",
              held: [at, RT],
              count: 1 + (t >= 0.8 ? 1 : 0),
              gauge,
              mark:
                t > 0.26 && t < 0.34
                  ? CHECK
                  : t >= 0.97
                    ? "재로그인"
                    : undefined,
            }) +
            fly(t, 0.12, 0.26, up(SY), "sid") +
            fly(t, 0.26, 0.38, toStore(SY), "조회") +
            fly(t, 0.38, 0.5, fromStore(SY), "없음", "off") +
            fly(t, 0.5, 0.62, down(SY), "401", "off") +
            fly(t, 0.12, 0.26, up(JY), "access") +
            fly(t, 0.34, 0.46, down(JY), "200", "bluebox") +
            fly(t, 0.7, 0.76, up(JY), "refresh") +
            fly(t, 0.76, 0.82, toStore(JY), "조회") +
            fly(t, 0.82, 0.88, fromStore(JY), "없음", "off") +
            fly(t, 0.88, 0.97, down(JY), "401", "off")
          );
        }
      ),
    ];
  },
};
