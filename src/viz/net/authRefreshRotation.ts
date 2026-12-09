import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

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

function scene(
  chips: Step,
  app: string,
  attacker: boolean,
  arrows: string
): string {
  let g =
    rect(20, 40, 110, 50, "box") +
    text(75, 62, "앱", "b") +
    text(75, 80, "보유 " + app, "mono sm mut");
  if (attacker)
    g +=
      rect(20, 150, 110, 50, "box") +
      text(75, 172, "공격자", "b") +
      text(75, 190, "보유 R1", "mono sm mut");
  g += rect(290, 40, 300, 160, "box") + text(440, 62, "서버", "b");
  g += text(440, 80, "refresh 저장소", "sm mut");
  g += rect(310, 96, 90, 34, CLS[chips.r1]) + text(355, 118, "R1", "mono b");
  g += text(
    410,
    118,
    NAME[chips.r1],
    "sm " + (chips.r1 === "valid" ? "b hot" : "mut"),
    "start"
  );
  if (chips.r2)
    g +=
      rect(310, 146, 90, 34, CLS[chips.r2]) +
      text(355, 168, "R2", "mono b") +
      text(
        410,
        168,
        NAME[chips.r2],
        "sm " + (chips.r2 === "valid" ? "b hot" : "mut"),
        "start"
      );
  return g + arrows;
}

const label = (x: number, y: number, s: string, cls: string) =>
  text(x, y, s, "mono sm " + cls);

export const viz: NetViz = {
  title: "refresh token rotation 과 재사용 탐지",
  label:
    "refresh token 을 쓸 때마다 새로 발급하고 이전 것을 폐기하며, 이미 쓴 토큰이 다시 오면 계열 전체를 폐기하는 과정",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const [login, rotated, reused] = rotationSim();
    const toApp = (s: string) =>
      arrow(290, 74, 130, 74, "wire blue") + label(210, 66, s, "blue");
    const fromApp = (s: string) =>
      arrow(130, 66, 290, 66, "wire hot") + label(210, 58, s, "hot");
    const fromAtk = (s: string) =>
      arrow(130, 166, 290, 166, "wire hot") + label(210, 158, s, "hot");
    const toAtk = (s: string) =>
      arrow(290, 174, 130, 174, "wire blue") + label(210, 192, s, "blue");
    return [
      {
        svg: scene(login, "R1", false, toApp("access A1 + R1")),
        caption:
          "로그인하면 서버가 access token 과 refresh token R1 을 발급하고 R1 을 저장소에 기록합니다.",
      },
      {
        svg: scene(login, "R1", false, fromApp("R1 제출")),
        caption: "access token 이 만료되면 앱이 R1 을 서버에 냅니다.",
      },
      {
        svg: scene(rotated, "R2", false, toApp("access A2 + R2")),
        caption:
          "서버는 R1 을 사용됨으로 바꾸고 새 access token 과 새 refresh token R2 를 발급합니다. 이것이 rotation 입니다.",
      },
      {
        svg: scene(rotated, "R2", true, fromAtk("R1 제출")),
        caption: "그런데 예전에 R1 을 탈취한 공격자가 R1 을 냅니다.",
      },
      {
        svg: scene(reused, "R2", true, toAtk("400 invalid_grant")),
        caption:
          "이미 쓴 R1 이 다시 들어오면 서버는 탈취를 의심해 그 계열의 토큰을 전부 폐기합니다.",
      },
      {
        svg: scene(reused, "R2", true, toApp("R2 → 400 invalid_grant")),
        caption:
          "정상 앱의 R2 도 폐기돼 다시 로그인해야 합니다. 대신 탈취된 토큰은 더 쓸 수 없습니다.",
      },
    ];
  },
};
