import { circle, lerp, rect, text, type NetViz } from "./svg.ts";
import { scene } from "./wfMotion.ts";

const CELLS = 8;
const WORKERS = 2;

/** 요청률이 고정일 때 지연이 길수록 MVC 에서 동시에 묶이는 스레드 수(개념도). */
export const mvcThreads = (latency: number) =>
  1 + Math.round((CELLS - 1) * latency);

function frame(lat: number, flow: number): string {
  const n = mvcThreads(lat);
  let g =
    text(20, 24, "개념도 · 요청 수 고정", "sm mut", "start") +
    text(250, 24, "지연", "sm b mut", "end") +
    rect(260, 14, 280, 12, "panel", 3) +
    rect(260, 14, Math.max(1, 280 * lat), 12, "bluebox", 3) +
    text(
      550,
      24,
      lat < 0.2 ? "낮음" : lat > 0.8 ? "높음" : "증가",
      "sm b",
      "start"
    ) +
    text(170, 62, "Spring MVC", "h") +
    text(510, 62, "WebFlux", "h");
  for (let i = 0; i < CELLS; i++)
    g += rect(30 + i * 34, 120, 28, 26, i < n ? "act" : "off", 4);
  for (let j = 0; j < WORKERS; j++)
    g +=
      rect(430 + j * 90, 120, 80, 26, "act", 4) +
      text(470 + j * 90, 137, "worker " + (j + 1), "sm b inv");
  let dots = "";
  for (let i = 0; i < 4; i++) {
    const u = (flow + i / 4) % 1;
    dots += circle(60 + i * 68, lerp(78, 112, u), 5, "cmp");
    dots += circle(450 + i * 56, lerp(78, 112, u), 5, "cmp");
  }
  return (
    g +
    dots +
    text(170, 176, "스레드 " + n, "b hot") +
    text(510, 176, "스레드 " + WORKERS + " (예)", "b hot")
  );
}

const lat = (a: number, b: number, caption: string) =>
  scene(12, p => frame(lerp(a, b, p), p * 2), caption);

export const viz: NetViz = {
  title: "지연이 커질 때 Spring MVC 와 WebFlux 의 스레드",
  label:
    "네트워크 I/O 지연이 커지면 Spring MVC 는 대기하는 스레드가 늘고 WebFlux 는 고정된 worker 수로 처리하는 개념도",
  W: 680,
  H: 196,
  scenes() {
    return [
      lat(0, 0, "지연이 거의 없으면 둘 다 스레드를 길게 붙잡지 않습니다."),
      lat(0, 0.6, "지연이 늘면 Spring MVC 는 대기하는 스레드가 늘어납니다."),
      lat(
        0.6,
        1,
        "WebFlux 는 지연이 커져도 고정된 소수의 worker 로 처리합니다."
      ),
      lat(
        1,
        1,
        "지연이 있는 네트워크 I/O 가 섞여야 WebFlux 의 이점이 드러납니다."
      ),
      lat(1, 0, "지연이 줄면 Spring MVC 의 스레드도 줄어 차이가 작아집니다."),
    ];
  },
};
