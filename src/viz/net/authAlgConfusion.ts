import { line, rect, text, type NetViz } from "./svg.ts";
import { film, fly } from "./authMotion.ts";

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

const Y = 100;
const GATE = 430;
const FOLLOW = "헤더 alg 따름";
const PINNED = "RS256 고정";
type Api = "idle" | "bad" | "ok";

function stage(policy: string, api: Api, atkKey: boolean, app = false) {
  return (
    line(120, Y, GATE, Y, "wire faint") +
    rect(20, 60, 100, 90, "box") +
    text(70, 84, app ? "앱" : "공격자", "b") +
    text(
      70,
      104,
      app ? "개인키 서명" : atkKey ? "공개키 보유" : "개인키 모름",
      "sm mut"
    ) +
    rect(GATE, 36, 155, 148, "box") +
    text(GATE + 77, 56, "서버", "b") +
    rect(GATE + 15, 124, 125, 26, "panel") +
    text(GATE + 77, 141, "공개키로 RS256 검증", "sm mut") +
    text(GATE + 77, 172, policy, "b " + (policy === FOLLOW ? "hot" : "blue")) +
    rect(
      605,
      76,
      65,
      48,
      api === "bad" ? "act" : api === "ok" ? "cmp" : "panel"
    ) +
    text(
      637,
      104,
      api === "bad" ? "위조 통과" : api === "ok" ? "허용" : "API",
      "b " + (api === "bad" ? "inv" : "")
    )
  );
}

/** 토큰 한 개가 서버를 지나는 한 번의 시도. 정책이 받아들이면 API 까지, 아니면 문 앞에서 401 로 튕긴다. */
function attempt(
  t: number,
  policy: "header" | "pinned",
  k: keyof typeof TOKENS,
  label: string
) {
  const ok = accepts(policy, TOKENS[k]);
  const cls = k === "ok" ? "bluebox" : "act";
  if (ok)
    return {
      api: (t >= 0.8 ? (k === "ok" ? "ok" : "bad") : "idle") as Api,
      chips: fly(
        t,
        0,
        0.8,
        [
          [160, Y],
          [555, Y],
        ],
        label,
        cls
      ),
    };
  const stop: [number, number][] = [
    [160, Y],
    [GATE - 50, Y],
  ];
  return {
    api: "idle" as Api,
    chips:
      fly(t, 0, 0.5, stop, label, cls) +
      fly(t, 0.5, 0.9, [stop[1], stop[0]], "거부", "off"),
  };
}

export const viz: NetViz = {
  title: "알고리즘 혼동 공격과 알고리즘 고정",
  label:
    "alg=none 과 RS256 공개키를 HS256 비밀로 쓰는 알고리즘 혼동 공격이 헤더를 믿는 서버에서 통과하고, 서버가 알고리즘을 고정하면 거부되는 과정",
  W: 680,
  H: 236,
  scenes() {
    const one =
      (p: "header" | "pinned", k: keyof typeof TOKENS, label: string) =>
      (t: number) => {
        const r = attempt(t, p, k, label);
        return (
          stage(p === "header" ? FOLLOW : PINNED, r.api, true, k === "ok") +
          r.chips
        );
      };
    const none = "alg=none";
    const hs = "HS256+공개키";
    return [
      film(
        9,
        "서버는 RS256 으로 발급한 토큰을 공개키로 검증하고, 공개키는 공개된 값이라 공격자도 압니다.",
        t =>
          stage(FOLLOW, "idle", t >= 0.95) +
          fly(
            t,
            0.2,
            0.95,
            [
              [GATE + 77, 137],
              [GATE + 77, 108],
              [160, 108],
              [75, 128],
            ],
            "공개키",
            "bluebox"
          )
      ),
      film(
        11,
        "헤더가 알고리즘을 정하는 서버는 alg 를 none 으로 바꾸고 서명을 지운 토큰을 통과시킵니다.",
        one("header", "none", none)
      ),
      film(
        11,
        "alg 를 HS256 으로 바꾸고 공개키를 HMAC 비밀로 서명한 토큰도 통과합니다.",
        one("header", "hs", hs)
      ),
      film(
        14,
        "서버가 허용 알고리즘을 RS256 으로 고정하면 none 토큰도 HS256 토큰도 거부됩니다.",
        t =>
          t < 0.5
            ? one("pinned", "none", none)(t * 2)
            : one("pinned", "hs", hs)(t * 2 - 1)
      ),
      film(
        9,
        "고정한 서버도 개인키로 서명한 정상 RS256 토큰은 통과시킵니다.",
        one("pinned", "ok", "RS256")
      ),
    ];
  },
};
