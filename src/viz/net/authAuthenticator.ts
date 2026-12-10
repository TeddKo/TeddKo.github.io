import { line, rect, text, type NetViz } from "./svg.ts";
import { chip, film, fly } from "./authMotion.ts";

/** 요청 n개가 같은 만료 토큰 T1 으로 401 을 받았을 때, 락을 순서대로 잡으며 처리한 결과. */
export function authenticatorSim(n: number) {
  let stored = "T1";
  let refreshCalls = 0;
  const retried: string[] = [];
  for (let i = 0; i < n; i++) {
    const sent = "T1";
    if (stored === sent) {
      refreshCalls++;
      stored = "T2";
    }
    retried.push(stored);
  }
  return { refreshCalls, retried };
}

const LANES = [
  { name: "요청 A", y: 60 },
  { name: "요청 B", y: 110 },
  { name: "요청 C", y: 160 },
];
const X0 = 250;
const X1 = 455;
const out = (y: number): [number, number][] => [
  [X0, y],
  [X1, y],
];
const back = (y: number): [number, number][] => [
  [X1, y],
  [X0, y],
];

function base(store: string, status: string[], lock = -1) {
  let g =
    LANES.map(l => line(230, l.y, 500, l.y, "wire faint")).join("") +
    rect(500, 30, 160, 160, "box") +
    text(580, 54, "서버", "b");
  g +=
    rect(20, 200, 230, 46, "panel") + text(135, 218, "앱 TokenStore", "sm mut");
  g += text(135, 236, store, "mono sm b");
  LANES.forEach((l, i) => {
    g += rect(20, l.y - 17, 100, 34, lock === i ? "cmp" : "box");
    g += text(70, l.y + 4, l.name, "b");
    g += text(
      128,
      l.y + 4,
      status[i] ?? "",
      "sm " + (lock === i ? "b hot" : "mut"),
      "start"
    );
  });
  return g;
}

export const viz: NetViz = {
  title: "401 이 동시에 터져도 refresh 는 한 번만",
  label:
    "요청 세 개가 동시에 401 을 받았을 때 OkHttp Authenticator 의 synchronized 로 refresh 를 한 번만 호출하고 나머지는 갱신된 토큰으로 재시도하는 과정",
  W: 680,
  H: 254,
  scenes() {
    const sim = authenticatorSim(LANES.length);
    const t1 = "access T1 · refresh R1";
    const t2 = "access T2 · refresh R2";
    const lane = (i: number) => LANES[i].y;
    return [
      film(
        12,
        "요청 A, B, C 가 같은 만료 토큰 T1 로 나가 셋 다 401 을 받습니다.",
        t =>
          base(t1, []) +
          LANES.map((l, i) => {
            const s = i * 0.08;
            return (
              fly(t, s, s + 0.35, out(l.y), "T1") +
              fly(t, 0.5 + s, 0.5 + s + 0.35, back(l.y), "401", "off")
            );
          }).join("")
      ),
      film(
        14,
        "synchronized 안으로는 한 번에 하나만 들어가 A 가 락을 잡고 B, C 는 기다립니다.",
        t =>
          base(
            t1,
            t > 0.5 ? ["락 획득", "대기", "대기"] : [],
            t > 0.5 ? 0 : -1
          ) +
          rect(326, 40, 8, 134, "act", 2) +
          text(330, 190, "synchronized", "mono sm hot") +
          LANES.map((l, i) =>
            t < 0.3
              ? chip(X0, l.y, "401", "off")
              : i === 0
                ? fly(
                    t,
                    0.3,
                    0.7,
                    [
                      [X0, l.y],
                      [400, l.y],
                    ],
                    "401",
                    "off",
                    true
                  )
                : fly(
                    t,
                    0.3,
                    0.6,
                    [
                      [X0, l.y],
                      [312, l.y],
                    ],
                    "401",
                    "off",
                    true
                  )
          ).join("") +
          fly(
            t,
            0,
            0.5,
            [
              [330, 20],
              [200, lane(0)],
            ],
            "락",
            "act",
            true
          )
      ),
      film(
        14,
        "A 는 Authenticator 가 붙지 않은 별도 클라이언트로 R1 을 보내 T2 와 R2 를 받아 저장합니다.",
        t =>
          base(t >= 0.95 ? t2 : t1, ["락 획득", "대기", "대기"], 0) +
          (t < 0.7 ? text(330, 48, "별도 클라이언트", "mono sm hot") : "") +
          chip(200, lane(0), "락", "act") +
          fly(
            t,
            0,
            0.35,
            [
              [240, lane(0) + 14],
              [X1, lane(0) + 14],
            ],
            "R1",
            "act"
          ) +
          fly(
            t,
            0.35,
            0.7,
            [
              [X1, lane(0) + 14],
              [240, lane(0) + 14],
            ],
            "T2·R2",
            "bluebox"
          ) +
          fly(
            t,
            0.7,
            1,
            [
              [240, lane(0) + 14],
              [240, 196],
            ],
            "T2·R2",
            "bluebox"
          )
      ),
      film(
        16,
        "B 와 C 는 저장된 T2 가 자기가 보낸 T1 과 다른 걸 보고 갱신 없이 T2 로 재시도합니다.",
        t => {
          const sd = (i: number) => (i === 0 ? 0 : 0.3 + i * 0.05);
          return (
            base(t2, [
              "T2 로 재시도",
              t > 0.3 ? "T2 로 재시도" : "대기",
              t > 0.35 ? "T2 로 재시도" : "대기",
            ]) +
            LANES.map((l, i) =>
              i === 0
                ? fly(t, 0, 0.3, out(l.y), "T2")
                : fly(
                    t,
                    sd(i),
                    sd(i) + 0.15,
                    [
                      [240, 196],
                      [240, l.y + 22],
                    ],
                    "T2",
                    "bluebox"
                  ) + fly(t, sd(i) + 0.17, sd(i) + 0.5, out(l.y), "T2")
            ).join("") +
            (t > 0.9
              ? text(
                  455,
                  235,
                  "refresh 호출 " +
                    sim.refreshCalls +
                    "번 · 재시도 " +
                    sim.retried.length +
                    "번",
                  "h hot"
                )
              : "")
          );
        }
      ),
    ];
  },
};
