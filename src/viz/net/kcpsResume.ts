import { rect, text, type NetViz } from "./svg.ts";
import { at, chip, sc, seg } from "./kcpsKit.ts";

/** main 이 하는 일을 순서대로: 출력 순서가 곧 사양의 실행 결과. */
export const OUTPUT = ["main continues", "after first resume", "result = AB"];
const X0 = 110;
const SW = 110;
const MAIN = ["start", "출력", "resume A", "출력", "resume B"];
const CO: boolean[] = [true, false, true, false, true];

const slot = (i: number) => X0 + i * SW;
const SAVED: [number, number] = [185, 190];

/** saved: 0 비어 있음, 1 새로 담김, 2 이미 재개에 쓴 cont. */
type St = { slot: number; p: number; out: number; saved: 0 | 1 | 2 };

const base = (s: St) => {
  let g =
    text(20, 62, "main 스레드", "b", "start") +
    text(20, 132, "코루틴", "b", "start") +
    rect(X0, 42, SW * 5, 36, "panel", 6) +
    rect(X0, 112, SW * 5, 36, "panel", 6) +
    rect(X0 - 2, 166, 150, 50, s.saved === 1 ? "cmp" : "soft", 6) +
    text(X0 + 4, 160, "saved", "b mono sm", "start") +
    rect(440, 160, 220, 80, "panel", 8) +
    text(450, 156, "출력", "b mut sm", "start");
  for (let i = 0; i <= s.slot; i++) {
    const f = i < s.slot ? 1 : s.p;
    g += rect(slot(i) + 3, 46, (SW - 6) * f, 28, "act", 4);
    if (f > 0.7) g += text(slot(i) + SW / 2, 64, MAIN[i], "b sm inv");
    if (CO[i])
      g +=
        rect(slot(i) + 3, 116, (SW - 6) * f, 28, "bluebox", 4) +
        (f > 0.7
          ? text(
              slot(i) + SW / 2,
              134,
              i === 4 && f >= 1 ? "끝" : "실행",
              "b sm inv"
            )
          : "");
    else g += rect(slot(i) + 3, 116, (SW - 6) * f, 28, "off", 4);
  }
  for (let k = 0; k < s.out; k++)
    g += text(452, 180 + k * 22, OUTPUT[k], "b mono sm", "start");
  if (s.saved)
    g += chip(SAVED[0], SAVED[1], "cont", s.saved === 1 ? "bluebox" : "off");
  return g;
};

export const viz: NetViz = {
  title: "startCoroutine 과 resume 으로 한 스레드에서 따라가기",
  label:
    "main 스레드가 start, 출력, resume A, 출력, resume B 를 차례로 하는 동안 코루틴이 중단과 재개를 반복하는 타임라인",
  W: 680,
  H: 250,
  scenes() {
    const st = (
      slot: number,
      p: number,
      out: number,
      saved: 0 | 1 | 2
    ): St => ({
      slot,
      p,
      out,
      saved,
    });
    const fly = (k: number, f: number, from: [number, number]) =>
      f > 0 && f < 1
        ? chip(...at(from, [540, 190 + k * 22 - 4], f), OUTPUT[k], "act")
        : "";
    return [
      sc(
        11,
        t => {
          const f = seg(t, 0.6, 1);
          let g = base(st(0, seg(t, 0, 0.6), 0, f >= 1 ? 1 : 0));
          if (f > 0 && f < 1)
            g += chip(...at([X0 + 90, 130], SAVED, f), "cont", "bluebox");
          return g;
        },
        "startCoroutine 은 첫 fetch() 에서 중단되고, cont 가 saved 에 담긴 채 곧바로 돌아옵니다."
      ),
      sc(
        11,
        t => {
          const f = seg(t, 0.6, 1);
          return (
            base(st(1, seg(t, 0, 0.6), f >= 1 ? 1 : 0, 1)) +
            fly(0, f, [slot(1) + 55, 60])
          );
        },
        "main 은 코루틴을 기다리지 않고 다음 줄로 가 main continues 를 찍습니다."
      ),
      sc(
        13,
        t => {
          const out = seg(t, 0, 0.3);
          const run = seg(t, 0.3, 0.8);
          const back = seg(t, 0.8, 1);
          let g = base(st(2, run, 1, back >= 1 ? 1 : 2));
          if (out < 1)
            g += chip(...at(SAVED, [slot(2) + 55, 130], out), "A", "bluebox");
          if (back > 0 && back < 1)
            g += chip(
              ...at([slot(2) + 90, 130], SAVED, back),
              "cont",
              "bluebox"
            );
          return g;
        },
        "resume(A) 가 두 번째 fetch() 까지 실행하고 다시 중단되며 cont 가 saved 에 담깁니다."
      ),
      sc(
        11,
        t => {
          const f = seg(t, 0.6, 1);
          return (
            base(st(3, seg(t, 0, 0.6), f >= 1 ? 2 : 1, 1)) +
            fly(1, f, [slot(3) + 55, 60])
          );
        },
        "main 이 이어서 after first resume 을 찍습니다."
      ),
      sc(
        15,
        t => {
          const go = seg(t, 0, 0.3);
          const run = seg(t, 0.3, 0.7);
          const f = seg(t, 0.7, 1);
          let g = base(st(4, run, f >= 1 ? 3 : 2, 2));
          if (go < 1)
            g += chip(...at(SAVED, [slot(4) + 55, 130], go), "B", "bluebox");
          return g + fly(2, f, [slot(4) + 55, 130]);
        },
        "resume(B) 가 나머지를 끝내 result = AB 가 찍힙니다.",
        100
      ),
    ];
  },
};
