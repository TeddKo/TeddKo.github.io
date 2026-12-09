import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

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
  { name: "요청 A", y: 50 },
  { name: "요청 B", y: 100 },
  { name: "요청 C", y: 150 },
];

function base(store: string, status: string[], arrows: string): string {
  let g = rect(500, 30, 160, 140, "box") + text(580, 54, "서버", "b");
  g +=
    rect(20, 186, 230, 46, "panel") + text(135, 206, "앱 TokenStore", "sm mut");
  g += text(135, 224, store, "mono sm b");
  LANES.forEach((l, i) => {
    g += rect(20, l.y - 17, 100, 34, status[i] === "락" ? "cmp" : "box");
    g += text(70, l.y + 4, l.name, "b");
    if (status[i])
      g += text(
        140,
        l.y + 4,
        status[i] === "락" ? "락 획득" : status[i],
        "sm " + (status[i] === "락" ? "b hot" : "mut"),
        "start"
      );
  });
  return g + arrows;
}

const send = (label: string, ys: number[], x1 = 120) =>
  ys
    .map(
      y =>
        arrow(x1, y - 6, 500, y - 6, "wire hot") +
        text((x1 + 500) / 2, y - 12, label, "mono sm hot")
    )
    .join("");
const reply = (label: string, ys: number[]) =>
  ys
    .map(
      y =>
        arrow(500, y + 6, 120, y + 6, "wire blue") +
        text(310, y + 20, label, "mono sm blue")
    )
    .join("");

export const viz: NetViz = {
  title: "401 이 동시에 터져도 refresh 는 한 번만",
  label:
    "요청 세 개가 동시에 401 을 받았을 때 OkHttp Authenticator 의 synchronized 로 refresh 를 한 번만 호출하고 나머지는 갱신된 토큰으로 재시도하는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const sim = authenticatorSim(LANES.length);
    const all = LANES.map(l => l.y);
    const t1 = "access T1 · refresh R1";
    const t2 = "access T2 · refresh R2";
    return [
      {
        svg: base(t1, ["", "", ""], send("Bearer T1", all)),
        caption:
          "화면이 열리면서 요청 A, B, C 가 같은 access token T1 로 나갑니다. T1 은 이미 만료됐습니다.",
      },
      {
        svg: base(t1, ["", "", ""], reply("401", all)),
        caption:
          "서버가 셋 다 401 을 돌려주고, 요청마다 Authenticator 가 호출됩니다.",
      },
      {
        svg: base(t1, ["락", "대기", "대기"], ""),
        caption:
          "synchronized 안으로는 한 번에 하나만 들어갑니다. A 가 먼저 잡고 B, C 는 기다립니다.",
      },
      {
        svg: base(t1, ["락", "대기", "대기"], send("refresh R1", [50], 330)),
        caption:
          "A 는 Authenticator 가 붙지 않은 별도 클라이언트로 R1 을 보내 갱신합니다.",
      },
      {
        svg: base(t2, ["T2 로 재시도", "대기", "대기"], reply("T2 · R2", [50])),
        caption: "새 토큰 쌍을 저장하고 A 는 T2 로 원래 요청을 재시도합니다.",
      },
      {
        svg: base(
          t2,
          ["T2 로 재시도", "T2 로 재시도", "T2 로 재시도"],
          send("Bearer T2", all)
        ),
        caption:
          "B, C 는 락을 잡고 저장된 토큰(T2)이 자기가 보낸 것(T1)과 다른 걸 보고, 갱신 없이 T2 로 재시도합니다.",
      },
      {
        svg: base(
          t2,
          ["T2 로 재시도", "T2 로 재시도", "T2 로 재시도"],
          text(
            460,
            215,
            "refresh 호출 " +
              sim.refreshCalls +
              "번 · 재시도 " +
              sim.retried.length +
              "번",
            "h hot"
          )
        ),
        caption:
          "R1 을 두 번 내면 rotation 서버가 재사용으로 보고 로그인이 풀리므로, 갱신은 반드시 한 번이어야 합니다.",
      },
    ];
  },
};
