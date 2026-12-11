import {
  chip,
  fly,
  hold,
  lerp,
  line,
  rect,
  scene,
  text,
  type Pt,
} from "./lsduKit.ts";
import type { NetViz } from "./svg.ts";

type Wire = "none" | "live" | "cut";
type U = {
  label: string;
  v: string;
  wire: Wire;
  proc: string | null;
  fresh?: boolean;
};
type St = {
  head: string;
  circuit: boolean;
  users: U[];
  mem: number | null;
  stuck?: boolean;
};

const Y = (i: number) => 64 + i * 74;
const MID = (i: number) => Y(i) + 33;
const WIRE_LABEL = (s: St) => (s.circuit ? "SignalR" : "WebSocket");

function draw(s: St, chips = ""): string {
  let g = text(340, 16, s.head, "h");
  g +=
    rect(430, 28, 240, 262, "panel", 8) + text(450, 50, "서버", "b", "start");
  if (s.mem !== null)
    g +=
      text(536, 50, "메모리", "sm mut", "end") +
      rect(542, 40, 108, 12, "panel", 3) +
      rect(542, 40, 108 * s.mem, 12, "bluebox", 3);
  s.users.forEach((u, i) => {
    const y = Y(i);
    g +=
      rect(10, y, 200, 66, "panel", 8) +
      text(22, y + 18, u.label, "sm b", "start");
    g +=
      rect(22, y + 28, 70, 28, u.fresh ? "cmp" : "box", 5) +
      text(57, y + 47, u.v, "b");
    g +=
      u.proc === null
        ? rect(450, y, 200, 66, "soft", 8) + text(550, y + 38, "없음", "sm mut")
        : rect(450, y, 200, 66, "cmp", 8) +
          text(
            550,
            y + 26,
            s.circuit ? "circuit" : "LiveView 프로세스",
            "b sm"
          ) +
          text(550, y + 52, (s.circuit ? "값 " : "assigns ") + u.proc, "b");
    if (u.wire === "live")
      g +=
        line(210, MID(i), 450, MID(i), "wire blue") +
        text(330, y + 16, WIRE_LABEL(s), "sm blue");
    if (u.wire === "cut")
      g +=
        line(210, MID(i), 290, MID(i), "wire dash faint") +
        line(370, MID(i), 450, MID(i), "wire dash faint") +
        text(330, y + 16, "끊김", "sm mut");
  });
  return g + chips;
}

const up = (i: number): Pt[] => [
  [246, MID(i)],
  [414, MID(i)],
];
const down = (i: number): Pt[] => [
  [414, MID(i)],
  [246, MID(i)],
];

const user = (
  label: string,
  v: string,
  wire: Wire,
  proc: string | null
): U => ({ label, v, wire, proc });

export const viz: NetViz = {
  title: "연결을 유지하는 서버 주도 모델",
  label:
    "Phoenix LiveView 와 Blazor Server 가 연결마다 서버에 상태를 두고 이벤트와 갱신을 주고받는 과정",
  W: 680,
  H: 290,
  scenes() {
    const lv = (users: U[], mem: number | null = null): St => ({
      head: "Phoenix LiveView",
      circuit: false,
      users,
      mem,
    });
    const bz = (users: U[]): St => ({
      head: "Blazor Server",
      circuit: true,
      users,
      mem: null,
    });
    const A = (v: string, wire: Wire, proc: string | null) =>
      user("사용자 A", v, wire, proc);

    const s1a = lv([A("-", "none", null)]);
    const s1 = [
      ...fly(down(0), 6, (x, y) =>
        draw(s1a, chip(x, y, 50, "HTML", "bluebox"))
      ),
      draw(lv([A("0", "none", null)])),
      draw(lv([A("0", "live", null)])),
      draw(lv([A("0", "live", "0")])),
      draw(lv([A("0", "live", "0")])),
    ];

    const s2a = lv([A("0", "live", "0")]);
    const s2 = [
      ...fly(up(0), 5, (x, y) => draw(s2a, chip(x, y, 54, "이벤트"))),
      draw(lv([A("0", "live", "1")])),
      ...fly(down(0), 5, (x, y) =>
        draw(lv([A("0", "live", "1")]), chip(x, y, 40, "diff", "bluebox"))
      ),
      draw(lv([{ ...A("1", "live", "1"), fresh: true }])),
    ];

    const a1 = A("1", "live", "1");
    const B = (v: string, wire: Wire, proc: string | null) =>
      user("사용자 B", v, wire, proc);
    const C = (v: string, wire: Wire, proc: string | null) =>
      user("사용자 C", v, wire, proc);
    const third = 1 / 3;
    const s3: string[] = [];
    s3.push(
      ...fly(up(1), 4, (x, y) =>
        draw(lv([a1, B("0", "none", null)], third), chip(x, y, 44, "연결"))
      )
    );
    for (const k of [0.5, 1]) {
      s3.push(draw(lv([a1, B("0", "live", "0")], lerp(third, 2 * third, k))));
    }
    const ab = [a1, B("0", "live", "0")];
    s3.push(
      ...fly(up(2), 4, (x, y) =>
        draw(
          lv([...ab, C("0", "none", null)], 2 * third),
          chip(x, y, 44, "연결")
        )
      )
    );
    for (const k of [0.5, 1]) {
      s3.push(draw(lv([...ab, C("0", "live", "0")], lerp(2 * third, 1, k))));
    }

    const t1 = (v: string, p: string) => user("탭 1", v, "live", p);
    const s4a = bz([t1("0", "0")]);
    const s4 = [
      ...fly(up(0), 5, (x, y) => draw(s4a, chip(x, y, 54, "이벤트"))),
      draw(bz([t1("0", "1")])),
      ...fly(down(0), 5, (x, y) =>
        draw(bz([t1("0", "1")]), chip(x, y, 62, "UI 갱신", "bluebox"))
      ),
      draw(bz([{ ...t1("1", "1"), fresh: true }])),
      draw(bz([t1("1", "1"), user("탭 2", "0", "none", null)])),
      draw(bz([t1("1", "1"), user("탭 2", "0", "live", null)])),
      draw(bz([t1("1", "1"), user("탭 2", "0", "live", "0")])),
    ];

    const cut = bz([user("탭 1", "1", "cut", "1")]);
    const s5 = [
      draw(bz([t1("1", "1")])),
      draw(cut),
      ...fly(
        [
          [246, MID(0)],
          [304, MID(0)],
        ],
        3,
        (x, y) => draw(cut, chip(x, y, 54, "이벤트"))
      ),
      ...hold(3, draw(cut, chip(304, MID(0), 54, "이벤트", "off"))),
    ];

    return [
      scene(
        "첫 화면은 HTTP 응답으로 그려지고, 연결이 올라가면 서버에 그 연결의 프로세스가 생깁니다.",
        s1
      ),
      scene(
        "이벤트를 보내면 프로세스의 assigns 가 바뀌고 달라진 부분의 diff 만 돌아옵니다.",
        s2
      ),
      scene(
        "연결이 늘 때마다 서버에 프로세스가 하나씩 생기고 메모리 막대도 함께 찹니다.",
        s3
      ),
      scene(
        "이벤트와 UI 갱신이 SignalR 연결로 오가고, 탭을 하나 더 열면 circuit 도 하나 더 생깁니다.",
        s4
      ),
      scene(
        "연결이 끊기면 이벤트가 서버에 닿지 못해 화면의 값과 circuit 의 값이 그대로 멈춥니다.",
        s5
      ),
    ];
  },
};
