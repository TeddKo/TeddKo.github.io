import {
  chip,
  circle,
  fly,
  line,
  rect,
  scene,
  text,
  type Pt,
} from "./lsduKit.ts";
import type { NetViz } from "./svg.ts";

type St = {
  head: string;
  val: string;
  server: boolean;
  browser: boolean;
  files: boolean;
  api: boolean;
  bar: number | null;
  wire: boolean;
  ring?: number;
  apiOn?: boolean;
};

function draw(s: St, chips = ""): string {
  let g = text(340, 16, s.head, "h");
  g += rect(10, 28, 250, 244, "panel", 8) + text(135, 48, "브라우저", "h");
  g +=
    text(75, 84, "카운터", "sm mut") +
    rect(40, 92, 70, 44, "box", 6) +
    text(75, 120, s.val, "h");
  g += rect(40, 156, 70, 30, "box", 6) + text(75, 175, "클릭", "b");
  g += s.browser
    ? rect(130, 92, 110, 94, "cmp", 8) + text(185, 144, "컴포넌트", "b sm")
    : rect(130, 92, 110, 94, "soft", 8) + text(185, 144, "없음", "sm mut");
  if (s.bar !== null)
    g +=
      text(40, 214, "내려받기", "sm mut", "start") +
      rect(40, 222, 200, 14, "panel", 4) +
      rect(40, 222, 200 * s.bar, 14, "bluebox", 4);
  g += rect(420, 28, 250, 244, "panel", 8) + text(545, 48, "서버", "h");
  g += s.server
    ? rect(440, 62, 210, 62, "cmp", 8) + text(545, 98, "컴포넌트", "b sm")
    : rect(440, 62, 210, 62, "soft", 8) + text(545, 98, "없음", "sm mut");
  if (s.files)
    g += rect(440, 140, 210, 40, "box", 6) + text(545, 165, "정적 파일", "b");
  if (s.api)
    g +=
      rect(440, 196, 210, 40, s.apiOn ? "cmp" : "box", 6) +
      text(545, 221, "API", "b");
  if (s.wire)
    g +=
      line(260, 93, 420, 93, "wire blue") + text(340, 70, "SignalR", "sm blue");
  if (s.ring) g += circle(75, 171, 8 + s.ring * 10, "soft");
  return g + chips;
}

const to = (x: number, y: number): Pt => [x, y];
const EV = [to(296, 93), to(380, 93)];
const EVB = [to(380, 93), to(296, 93)];

const st = (head: string, o: Partial<St> = {}): St => ({
  head,
  val: "0",
  server: false,
  browser: false,
  files: false,
  api: false,
  bar: null,
  wire: false,
  ...o,
});

/** 같은 위치에서 클릭 링이 퍼지고 숫자가 오른다. */
const click = (s: St, val: string): string[] => [
  draw({ ...s, ring: 1 }),
  draw({ ...s, ring: 2, val }),
  draw({ ...s, val }),
];

const sc = (caption: string, steps: string[]) => scene(caption, steps, 75);

export const viz: NetViz = {
  title: "Blazor 렌더 모드, 컴포넌트가 도는 곳",
  label:
    "Blazor 의 Static Server, Interactive Server, WebAssembly, Auto 모드에서 컴포넌트가 실행되는 위치와 서버 왕복",
  W: 680,
  H: 290,
  scenes() {
    const S = st("Static Server", { server: true });
    const arrived = { ...S, val: "0", server: false };
    const sStatic = [
      draw(S),
      ...fly([to(380, 93), to(296, 93)], 5, (x, y) =>
        draw(S, chip(x, y, 50, "HTML", "bluebox"))
      ),
      draw(arrived),
      ...click(arrived, "0"),
      ...click(arrived, "0"),
    ];

    const I = st("Interactive Server", { server: true, wire: true });
    const sServer = [
      draw({ ...I, ring: 1 }),
      draw({ ...I, ring: 2 }),
      ...fly(EV, 5, (x, y) => draw(I, chip(x, y, 54, "이벤트"))),
      draw({ ...I, val: "0" }),
      ...fly(EVB, 5, (x, y) => draw(I, chip(x, y, 62, "UI 갱신", "bluebox"))),
      draw({ ...I, val: "1" }),
    ];

    const W = st("Interactive WebAssembly", { files: true, api: true });
    const sWasm = [
      ...fly([to(440, 160), to(262, 150)], 5, (x, y) =>
        draw({ ...W, bar: 0.5 }, chip(x, y, 70, "앱 · 런타임", "bluebox"))
      ),
      draw({ ...W, browser: true, bar: 1 }),
      ...click({ ...W, browser: true, bar: 1 }, "1"),
      ...click({ ...W, browser: true, bar: 1, val: "1" }, "2"),
      ...fly([to(262, 120), to(420, 216)], 4, (x, y) =>
        draw(
          { ...W, browser: true, bar: 1, val: "2" },
          chip(x, y, 70, "API 요청")
        )
      ),
      draw({ ...W, browser: true, bar: 1, val: "2", apiOn: true }),
      ...fly([to(420, 216), to(262, 120)], 4, (x, y) =>
        draw(
          { ...W, browser: true, bar: 1, val: "2", apiOn: true },
          chip(x, y, 50, "응답", "bluebox")
        )
      ),
    ];

    const A1 = st("Interactive Auto, 첫 방문", {
      server: true,
      wire: true,
      files: true,
    });
    const sAuto1 = [
      ...fly(EV, 5, (x, y) =>
        draw({ ...A1, bar: 0.3 }, chip(x, y, 54, "이벤트"))
      ),
      draw({ ...A1, bar: 0.5 }),
      ...fly(EVB, 5, (x, y) =>
        draw({ ...A1, bar: 0.5 }, chip(x, y, 62, "UI 갱신", "bluebox"))
      ),
      draw({ ...A1, bar: 0.8, val: "1" }),
      draw({ ...A1, bar: 1, val: "1" }),
    ];

    const A2 = st("Interactive Auto, 번들을 받은 뒤의 방문", {
      files: true,
      bar: 1,
      val: "0",
    });
    const sAuto2 = [
      draw(A2),
      ...fly([to(140, 229), to(185, 173)], 5, (x, y) =>
        draw(A2, chip(x, y, 50, "번들", "bluebox"))
      ),
      draw({ ...A2, browser: true }),
      ...click({ ...A2, browser: true }, "1"),
      ...click({ ...A2, browser: true, val: "1" }, "2"),
    ];

    return [
      sc(
        "서버가 HTML 을 한 번 그려 보내면 끝이라서 클릭 링만 퍼질 뿐 아무 일도 일어나지 않습니다.",
        sStatic
      ),
      sc(
        "컴포넌트는 서버에서 돌고, 클릭 이벤트와 UI 갱신이 SignalR 연결로 오갑니다.",
        sServer
      ),
      sc(
        "정적 파일로 앱과 런타임을 내려받은 뒤에는 클릭이 브라우저 안에서 끝나고 API 만 서버를 부릅니다.",
        sWasm
      ),
      sc(
        "첫 방문에서는 서버가 컴포넌트를 돌리는 동안 번들이 내려받아집니다.",
        sAuto1
      ),
      sc(
        "번들을 받은 뒤의 방문부터는 같은 컴포넌트가 브라우저에서 돌고 클릭은 서버를 거치지 않습니다.",
        sAuto2
      ),
    ];
  },
};
