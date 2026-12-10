import { line, rect, text, type NetViz } from "./svg.ts";
import { fly, film } from "./authMotion.ts";

export type Chip = "valid" | "used" | "revoked";
export type Step = { label: string; r1: Chip; r2: Chip | null };

/** refresh 요청의 결과를 순서대로 적용한다. 이미 쓴 토큰이 다시 오면 계열 전체를 폐기한다. */
export function rotationSim(): Step[] {
  const state: Record<string, Chip> = { R1: "valid" };
  let current = "R1";
  const snap = (label: string): Step => ({
    label,
    r1: state.R1,
    r2: state.R2 ?? null,
  });
  const out = [snap("로그인")];
  const refresh = (token: string): void => {
    if (state[token] !== "valid") {
      for (const k of Object.keys(state)) state[k] = "revoked";
      return;
    }
    state[token] = "used";
    current = "R" + (Object.keys(state).length + 1);
    state[current] = "valid";
  };
  refresh("R1");
  out.push(snap("정상 refresh"));
  refresh("R1");
  out.push(snap("R1 재사용"));
  return out;
}

const CLS: Record<Chip, string> = { valid: "cmp", used: "off", revoked: "off" };
const NAME: Record<Chip, string> = {
  valid: "유효",
  used: "사용됨",
  revoked: "계열 폐기",
};

const APP_Y = 60;
const ATK_Y = 170;
const SX = 300;
const route = (y: number, rev = false): [number, number][] =>
  rev
    ? [
        [SX - 10, y],
        [190, y],
      ]
    : [
        [190, y],
        [SX - 10, y],
      ];

function scene(chips: Step, held: string, attacker: string, note = ""): string {
  let g =
    line(130, APP_Y, SX, APP_Y, "wire faint") +
    line(130, ATK_Y, SX, ATK_Y, "wire faint") +
    rect(20, APP_Y - 25, 110, 50, "box") +
    text(75, APP_Y - 3, "앱", "b") +
    text(75, APP_Y + 14, held, "mono sm mut") +
    rect(20, ATK_Y - 25, 110, 50, "box") +
    text(75, ATK_Y - 3, "공격자", "b") +
    text(75, ATK_Y + 14, attacker, "mono sm mut");
  g +=
    rect(SX, 30, 340, 170, "box") +
    text(SX + 170, 52, "서버 · refresh 저장소", "b");
  const slot = (y: number, n: string, c: Chip | null) =>
    c
      ? rect(SX + 20, y, 90, 34, CLS[c]) +
        text(SX + 65, y + 22, n, "mono b") +
        text(
          SX + 124,
          y + 22,
          NAME[c],
          "sm " + (c === "valid" ? "b hot" : "mut"),
          "start"
        )
      : "";
  g += slot(80, "R1", chips.r1) + slot(130, "R2", chips.r2);
  if (note) g += text(SX + 170, 218, note, "h hot");
  return g;
}

export const viz: NetViz = {
  title: "refresh token rotation 과 재사용 탐지",
  label:
    "refresh token 을 쓸 때마다 새로 발급하고 이전 것을 폐기하며, 이미 쓴 토큰이 다시 오면 계열 전체를 폐기하는 과정",
  W: 680,
  H: 236,
  scenes() {
    const [login, rotated, reused] = rotationSim();
    return [
      film(
        12,
        "로그인하면 서버가 refresh token R1 을 기록하고 앱에 내려주는데, 이 R1 을 공격자가 훔칩니다.",
        t =>
          scene(login, t >= 0.7 ? "보유 R1" : "", t >= 0.95 ? "보유 R1" : "") +
          fly(t, 0, 0.7, route(APP_Y, true), "R1", "bluebox") +
          fly(
            t,
            0.6,
            0.95,
            [
              [75, APP_Y + 30],
              [75, ATK_Y - 30],
            ],
            "R1 복사",
            "off"
          )
      ),
      film(
        14,
        "access token 이 만료돼 R1 을 내면 서버는 R1 을 사용됨으로 바꾸고 새 R2 를 내려줍니다.",
        t => {
          const st: Step =
            t < 0.3
              ? login
              : t < 0.5
                ? { ...rotated, r2: null, r1: "used" }
                : rotated;
          return (
            scene(
              st,
              t < 0.3 ? "보유 R1" : t < 0.9 ? "" : "보유 R2",
              "보유 R1"
            ) +
            fly(t, 0, 0.3, route(APP_Y), "R1") +
            fly(t, 0.5, 0.9, route(APP_Y, true), "R2", "bluebox")
          );
        }
      ),
      film(
        14,
        "이미 쓴 R1 을 공격자가 내면 서버는 탈취로 보고 R1, R2 계열 전체를 폐기합니다.",
        t => {
          const st = t < 0.4 ? rotated : reused;
          return (
            scene(st, "보유 R2", "보유 R1", t > 0.9 ? "계열 폐기" : "") +
            fly(t, 0, 0.4, route(ATK_Y), "R1") +
            fly(t, 0.45, 0.85, route(ATK_Y, true), "거부", "off")
          );
        }
      ),
      film(
        12,
        "정상 앱의 R2 도 폐기돼 거부되고 다시 로그인해야 합니다.",
        t =>
          scene(
            reused,
            t >= 0.9 ? "로그아웃" : "보유 R2",
            "보유 R1",
            t > 0.9 ? "재로그인 필요" : ""
          ) +
          fly(t, 0, 0.4, route(APP_Y), "R2") +
          fly(t, 0.45, 0.85, route(APP_Y, true), "거부", "off")
      ),
    ];
  },
};
