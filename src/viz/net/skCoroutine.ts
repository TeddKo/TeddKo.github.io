import { arrow, circle, rect, text } from "./svg.ts";
import {
  along,
  chip,
  frames,
  node,
  pill,
  pt,
  seg,
  V,
  type P,
} from "./skKit.ts";

const ktor = frames(
  10,
  p => {
    const y1 = 82;
    const y2 = 172;
    const pos: P =
      p < 0.3
        ? [150, y1]
        : p < 0.4
          ? pt([150, y1], [150, y2], seg(p, 0.3, 0.4))
          : p < 0.65
            ? [150, y2]
            : p < 0.75
              ? pt([150, y2], [150, y1], seg(p, 0.65, 0.75))
              : [150, y1];
    const f1 =
      p < 0.3
        ? seg(p, 0, 0.3) * 0.5
        : p < 0.75
          ? 0.5
          : 0.5 + 0.5 * seg(p, 0.75, 1);
    const f2 = p < 0.4 ? 0 : 0.5 * seg(p, 0.4, 0.65);
    const run1 = p < 0.3 || p >= 0.75;
    const run2 = p >= 0.4 && p < 0.65;
    const lane = (
      y: number,
      label: string,
      f: number,
      run: boolean,
      sub: string,
      done: boolean
    ) =>
      node(200, y, 300, 64, label, run ? "cmp" : "box", sub) +
      rect(216, y + 46, 268, 8, "panel", 3) +
      (f > 0.02
        ? rect(216, y + 46, 268 * f, 8, done ? "bluebox" : "act", 3)
        : "");
    return (
      lane(50, "요청 1", f1, run1, run1 ? "" : "suspend", f1 >= 1) +
      lane(
        140,
        "요청 2",
        f2,
        run2,
        run2 ? "" : p < 0.4 ? "" : "suspend",
        false
      ) +
      chip(pos, "스레드", "act") +
      text(580, 90, "call.respond", "sm mut") +
      text(580, 180, "call.respond", "sm mut")
    );
  },
  "핸들러와 call.respond 는 일시 중단 함수라서, 요청 1 이 suspend 로 멈추면 스레드는 요청 2 를 이어 실행할 수 있습니다."
);

const classpath = frames(
  8,
  p => {
    const a = seg(p, 0, 0.4);
    const b = seg(p, 0.45, 0.85);
    const both = b >= 1;
    return (
      node(20, 50, 220, 40, "kotlinx-coroutines-core", a >= 1 ? "cmp" : "box") +
      node(
        20,
        150,
        220,
        40,
        "kotlinx-coroutines-reactor",
        b >= 1 ? "cmp" : "box"
      ) +
      node(300, 80, 110, 80, "클래스패스") +
      node(
        470,
        90,
        180,
        64,
        "suspend · Flow",
        both ? "cmp" : "off",
        "컨트롤러"
      ) +
      arrow(410, 120, 469, 120) +
      (a > 0 && a < 1 ? chip(pt([240, 70], [330, 128], a), "", "act") : "") +
      (b > 0 && b < 1 ? chip(pt([240, 170], [330, 146], b), "", "act") : "") +
      (a >= 1 ? chip([330, 128], "", "bluebox") : "") +
      (b >= 1 ? chip([330, 146], "", "bluebox") : "")
    );
  },
  "kotlinx-coroutines-core 와 kotlinx-coroutines-reactor 가 둘 다 클래스패스에 있으면 컨트롤러에서 suspend 와 Flow 를 씁니다."
);

const slots = [250, 340, 430];
const servlet = frames(
  9,
  p => {
    const cnt = Math.min(3, Math.floor(p * 3.6));
    const stuck = cnt >= 1;
    let g =
      node(30, 100, 150, 64, "suspend 컨트롤러") +
      node(210, 100, 130, 64, "서블릿 스택") +
      node(370, 100, 280, 64, "JPA 블로킹 호출", stuck ? "cmp" : "box") +
      arrow(180, 148, 209, 148) +
      arrow(340, 148, 369, 148) +
      text(510, 190, "스레드 (예시)", "sm mut");
    for (let i = 0; i < 3; i++) {
      const t = seg(p, i * 0.28, i * 0.28 + 0.3);
      const c: P = along(
        [
          [20, 148],
          [440 + i * 60, 148],
        ],
        t
      );
      if (t > 0) g += chip(c, "", t >= 1 ? "act" : "bluebox", 8);
    }
    return g;
  },
  "suspend 를 써도 서블릿 스택이라 JPA 같은 블로킹 호출은 남아, 호출이 끝날 때까지 스레드가 묶입니다."
);

const flux = frames(
  10,
  p => {
    const swap = seg(p, 0, 0.35);
    const done = swap >= 1;
    let g =
      node(10, 100, 150, 64, "suspend 컨트롤러") +
      node(
        200,
        100,
        140,
        64,
        done ? "WebFlux" : "서블릿 스택",
        done ? "cmp" : "box"
      ) +
      node(380, 100, 140, 64, "논블로킹 호출", done ? "cmp" : "off", "R2DBC") +
      arrow(160, 148, 199, 148) +
      arrow(340, 148, 379, 148) +
      arrow(520, 148, 570, 148) +
      text(615, 152, "응답", "b");
    if (!done && swap > 0)
      g += pill(pt([700, 60], [270, 60], swap), 90, "WebFlux");
    if (done) {
      for (let j = 0; j < 4; j++) {
        const t = seg(p, 0.4 + j * 0.1, 0.4 + j * 0.1 + 0.4);
        if (t > 0 && t < 1)
          g += chip(
            along(
              [
                [10, 190],
                [585, 190],
              ],
              t
            ),
            "",
            "bluebox",
            7
          );
      }
    }
    return g;
  },
  "서버 전체를 논블로킹으로 만들려면 서블릿 스택을 WebFlux 로 바꾸고 호출하는 쪽도 논블로킹이어야 합니다."
);

const virt = frames(
  10,
  p => {
    const grow = seg(p, 0.2, 0.5);
    const slotsN = Math.round(3 + 6 * grow);
    let g =
      text(30, 110, "스레드", "b", "start") +
      text(30, 200, "요청", "b", "start");
    if (p >= 0.2) g += pill([340, 40], 200, "JDK 21 가상 스레드", "cmp");
    for (let i = 0; i < 9; i++) {
      const x = 130 + i * 62;
      if (i < slotsN) g += rect(x - 22, 88, 44, 34, "soft", 6);
      const t =
        i < 3 ? 1 : seg(p, 0.5 + (i - 3) * 0.06, 0.5 + (i - 3) * 0.06 + 0.15);
      const c: P = i < slotsN ? pt([x, 200], [x, 105], t) : [x, 200];
      g += circle(c[0], c[1], 9, t >= 1 ? "act" : "off");
    }
    return g;
  },
  "JDK 21 가상 스레드는 스레드 수의 한계를 완화합니다."
);

export const viz = V(
  "Ktor 는 코루틴 위에서 시작하고, Spring 은 기존 모델에 코루틴을 얹는다",
  "Ktor 의 suspend 핸들러, Spring MVC 의 suspend 지원과 서블릿 스택의 블로킹 호출, WebFlux 와 가상 스레드 선택지",
  250,
  [ktor, classpath, servlet, flux, virt]
);
