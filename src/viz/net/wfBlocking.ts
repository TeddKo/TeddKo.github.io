import { circle, lerp, rect, text, type NetViz } from "./svg.ts";
import { along, scene, seg, type Pt } from "./wfMotion.ts";

type St = "wait" | "run" | "done" | "stuck" | "gone";
type Chip = { t: string; st: St; dx?: number };

const CX = (i: number) => 34 + i * 130;

const CLS: Record<St, string> = {
  wait: "box",
  run: "act",
  done: "cmp",
  stuck: "act",
  gone: "soft",
};

function strip(
  title: string,
  chips: Chip[],
  extra: string,
  note: string
): string {
  let g = text(20, 22, title, "h", "start") + rect(20, 36, 420, 56, "panel");
  chips.forEach((c, i) => {
    const x = CX(i) + (c.dx ?? 0);
    g += rect(x, 48, 118, 32, CLS[c.st]);
    if (c.st !== "gone")
      g += text(
        x + 59,
        69,
        c.t,
        "sm b" +
          (c.st === "run" || c.st === "stuck"
            ? " inv"
            : c.st === "wait"
              ? " mut"
              : " hot")
      );
  });
  return g + extra + text(340, 212, note, "b hot");
}

const names = ["요청 A", "요청 B", "요청 C"];

function sweep(p: number): string {
  const k = Math.min(3, Math.floor(p * 3 + 0.001));
  let out = "";
  const chips: Chip[] = names.map((t, i) => ({
    t,
    st: i < k ? "done" : i === k && p < 1 ? "run" : "wait",
  }));
  if (p >= 1) chips.forEach(c => (c.st = "done"));
  names.forEach((_, i) => {
    const u = seg(p, i / 3, (i + 1) / 3);
    if (u > 0 && u < 1)
      out += circle(
        ...along(
          [
            [CX(i) + 59, 80],
            [CX(i) + 59, 100],
            [500, 100],
          ],
          u
        ),
        7,
        "bluebox"
      );
  });
  return strip(
    "이벤트 루프 스레드",
    chips,
    out + text(560, 104, "응답", "sm mut"),
    "대기 0"
  );
}

function stall(p: number): string {
  const chips: Chip[] = [
    { t: "Thread.sleep()", st: "stuck" },
    { t: "요청 B", st: "wait" },
    { t: "요청 C", st: "wait" },
  ];
  let g = rect(CX(0), 82, 118 * seg(p, 0, 1), 6, "bluebox", 3);
  [0, 1, 2, 3].forEach(i => {
    const s = i * 0.18;
    const u = seg(p, s, s + 0.5);
    if (u > 0)
      g += circle(
        lerp(0, 40 + (3 - i) * 22, u),
        130,
        8,
        u < 1 ? "bluebox" : "off"
      );
  });
  return strip(
    "이벤트 루프 스레드",
    chips,
    g + text(20, 152, "대기 요청", "sm mut", "start"),
    "멈춘 요청 3"
  );
}

function guard(p: number): string {
  const hit = seg(p, 0, 0.35);
  const shake = hit < 1 && hit > 0 ? (Math.round(p * 20) % 2 ? 5 : -5) : 0;
  const caught = p >= 0.35;
  const chips: Chip[] = [
    { t: "block()", st: caught ? "gone" : "run", dx: shake },
    { t: "다른 블로킹 호출", st: p >= 0.5 ? "stuck" : "wait" },
    { t: "요청 C", st: "wait" },
  ];
  const tag = caught
    ? rect(60, 112 + 14 * (1 - seg(p, 0.35, 0.6)), 200, 26, "act") +
      text(
        160,
        129 + 14 * (1 - seg(p, 0.35, 0.6)),
        "IllegalStateException",
        "sm b inv"
      )
    : "";
  return strip(
    "single / parallel 스케줄러 스레드",
    chips,
    tag,
    caught ? "block() 예외, 나머지 미검출" : "블로킹 호출 2"
  );
}

function move(p: number): string {
  const u = seg(p, 0, 0.35);
  const k = p < 0.35 ? -1 : p < 0.65 ? 1 : p < 0.9 ? 2 : 3;
  const chips: Chip[] = [
    { t: "", st: "gone" },
    { t: "요청 B", st: k > 1 ? "done" : k === 1 ? "run" : "wait" },
    { t: "요청 C", st: k > 2 ? "done" : k === 2 ? "run" : "wait" },
  ];
  const w = seg(p, 0.35, 1);
  const pts: Pt[] = [
    [CX(0) + 59, 64],
    [CX(0) + 59, 120],
    [565, 120],
    [565, 79],
  ];
  const [cx, cy] = along(pts, u);
  const pool =
    text(470, 22, "boundedElastic", "h", "start") +
    rect(470, 36, 190, 56, "panel") +
    rect(484, 48, 162, 8, "panel", 3) +
    (w > 0 ? rect(484, 48, 162 * w, 8, "bluebox", 3) : "");
  return (
    strip("이벤트 루프 스레드", chips, pool, "boundedElastic 로 이동") +
    (u < 1
      ? rect(cx - 59, cy - 16, 118, 32, "act") +
        text(cx, cy + 5, "Thread.sleep()", "sm b inv")
      : rect(484, 62, 162, 24, "act") +
        text(565, 79, "Thread.sleep()", "sm b inv"))
  );
}

function hound(p: number): string {
  const x = lerp(420, CX(0) + 59, seg(p, 0, 0.6));
  const found = p >= 0.6;
  const chips: Chip[] = [
    {
      t: "Thread.sleep()",
      st: found && Math.round(p * 20) % 2 ? "done" : "stuck",
    },
    { t: "요청 B", st: "wait" },
    { t: "요청 C", st: "wait" },
  ];
  let g =
    rect(x - 45, 98, 90, 26, "bluebox") +
    text(x, 115, "BlockHound", "sm b inv");
  if (found)
    g +=
      rect(CX(0) - 10, 128, 140, 26, "cmp") +
      text(CX(0) + 60, 145, "Blocking call!", "sm b hot");
  return strip(
    "논블로킹 표시 스레드",
    chips,
    g,
    found ? "블로킹 호출 1 검출" : "감시 중"
  );
}

export const viz: NetViz = {
  title: "이벤트 루프를 막는 블로킹 호출과 대처",
  label:
    "이벤트 루프 스레드에서 블로킹 호출이 실행되면 그 스레드가 맡은 모든 요청이 멈추고, boundedElastic 으로 옮기거나 BlockHound 로 찾는 과정",
  W: 680,
  H: 230,
  scenes() {
    return [
      scene(
        9,
        sweep,
        "이벤트 루프 스레드 하나가 여러 요청을 차례로 맡아 빠르게 넘깁니다."
      ),
      scene(
        9,
        stall,
        "막히는 코드가 실행되는 동안 그 스레드의 요청이 모두 멈춥니다."
      ),
      scene(
        9,
        guard,
        "single·parallel 스케줄러 안의 block() 은 IllegalStateException 을 던지지만 모든 블로킹 호출을 잡지는 못합니다."
      ),
      scene(
        11,
        move,
        "피할 수 없는 블로킹 호출은 boundedElastic 으로 옮겨 이벤트 루프를 풀어 줍니다."
      ),
      scene(
        9,
        hound,
        "BlockHound 는 논블로킹 스레드에서 일어난 블로킹 호출을 오류로 보고합니다."
      ),
    ];
  },
};
