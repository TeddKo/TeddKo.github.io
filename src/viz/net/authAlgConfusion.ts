import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export type Alg = "none" | "HS256" | "RS256";
export type Signed = "none" | "publicKey" | "privateKey";
export type Tok = { alg: Alg; signedWith: Signed };

/** 서버는 RS256 으로 발급하고 공개키로 검증한다. 공개키는 공격자도 안다. */
export const TOKENS: Record<"none" | "hs" | "ok", Tok> = {
  none: { alg: "none", signedWith: "none" },
  hs: { alg: "HS256", signedWith: "publicKey" },
  ok: { alg: "RS256", signedWith: "privateKey" },
};

/** header: 헤더의 alg 를 따른다(취약). pinned: 허용 알고리즘을 RS256 으로 고정한다. */
export function accepts(policy: "header" | "pinned", t: Tok): boolean {
  const alg = policy === "header" ? t.alg : "RS256";
  if (alg !== t.alg) return false;
  if (alg === "none") return true;
  if (alg === "HS256") return t.signedWith === "publicKey";
  return t.signedWith === "privateKey";
}

const ATTACKER =
  rect(20, 50, 130, 64, "box") +
  text(85, 74, "공격자", "b") +
  text(85, 95, "공개키만 앎", "sm mut");

function server(
  policy: string,
  how: string,
  verdict: string,
  ok: boolean | null
): string {
  let g =
    rect(400, 20, 260, 190, "box") +
    text(530, 42, "서버 (RS256 서비스)", "b") +
    text(530, 62, "공개키로 검증", "sm mut") +
    (policy
      ? text(412, 92, "검증 방식", "sm mut", "start") +
        text(
          412,
          110,
          policy,
          "b" + (policy.includes("따름") ? " hot" : " blue"),
          "start"
        )
      : "");
  if (how) g += text(412, 138, how, "sm", "start");
  if (ok !== null)
    g +=
      rect(412, 156, 236, 40, ok ? "cmp" : "off") +
      text(530, 181, verdict, "b" + (ok ? " hot" : ""));
  return g;
}

const send = (head: string, sig: string) =>
  arrow(150, 74, 400, 74, "wire hot") +
  text(275, 62, head, "mono sm hot") +
  text(275, 96, sig, "sm mut");

const FOLLOW = "헤더 alg 를 따름";
const PINNED = "RS256 고정";

const cell = (x: number, y: number, ok: boolean) =>
  rect(x, y, 140, 34, ok ? "cmp" : "off") +
  text(x + 70, y + 22, ok ? "통과" : "거부", "b" + (ok ? " hot" : ""));

function table(): string {
  const cols = ["alg=none", "HS256 + 공개키", "정상 RS256"];
  const keys = ["none", "hs", "ok"] as const;
  let g = "";
  cols.forEach((c, i) => (g += text(210 + i * 150 + 70, 36, c, "sm b")));
  (["header", "pinned"] as const).forEach((p, r) => {
    const y = 50 + r * 50;
    g += text(
      20,
      y + 22,
      p === "header" ? FOLLOW : PINNED,
      "b" + (p === "header" ? " hot" : " blue"),
      "start"
    );
    keys.forEach(
      (k, i) => (g += cell(210 + i * 150, y, accepts(p, TOKENS[k])))
    );
  });
  return g;
}

export const viz: NetViz = {
  title: "알고리즘 혼동 공격과 알고리즘 고정",
  label:
    "alg=none 과 RS256 공개키를 HS256 비밀로 쓰는 알고리즘 혼동 공격이 헤더를 믿는 서버에서 통과하고, 서버가 알고리즘을 고정하면 거부되는 과정",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const none = send('{"alg":"none"}', "서명 없음");
    const hs = send('{"alg":"HS256"}', "서명 = HMAC(공개키, …)");
    return [
      {
        svg: ATTACKER + server("", "", "", null),
        caption:
          "서버는 RS256 으로 발급한 토큰을 공개키로 검증합니다. 공개키는 공개된 값이라 공격자도 알지만 개인키는 모릅니다.",
      },
      {
        svg:
          ATTACKER +
          none +
          server(
            FOLLOW,
            "none 이면 서명 검사 생략",
            "통과: 위조 성공",
            accepts("header", TOKENS.none)
          ),
        caption:
          "공격 1: 헤더를 alg=none 으로 바꾸고 서명을 지웁니다. 서버가 헤더 alg 를 믿으면 서명 검사 없이 통과합니다.",
      },
      {
        svg:
          ATTACKER +
          hs +
          server(
            FOLLOW,
            "HS256 이면 공개키를 HMAC 비밀로 검증",
            "통과: 위조 성공",
            accepts("header", TOKENS.hs)
          ),
        caption:
          "공격 2: alg 를 HS256 으로 바꾸고 공개키를 HMAC 비밀로 서명합니다. 서버가 헤더를 따르면 통과합니다.",
      },
      {
        svg:
          ATTACKER +
          none +
          server(
            PINNED,
            "alg 가 RS256 이 아니면 거부",
            "401 거부",
            accepts("pinned", TOKENS.none)
          ),
        caption:
          "방어: 서버가 허용 알고리즘을 RS256 으로 고정하면 alg=none 토큰은 헤더와 무관하게 거부됩니다.",
      },
      {
        svg:
          ATTACKER +
          hs +
          server(
            PINNED,
            "공개키는 RS256 검증에만 사용",
            "401 거부",
            accepts("pinned", TOKENS.hs)
          ),
        caption:
          "키마다 알고리즘을 묶어 두면 공개키는 HMAC 비밀로 쓰일 수 없어 HS256 위조도 거부됩니다.",
      },
      {
        svg: table(),
        caption:
          "헤더가 알고리즘을 정하게 두면 위조가 통과하고, 서버가 고정하면 정상 토큰만 통과합니다.",
      },
    ];
  },
};
