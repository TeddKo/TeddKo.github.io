import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, clamp, frames, at } from "./ek4Util.ts";

export const N = 5;
/** += 로 x 번째 원소를 붙일 때 새 리스트로 복사하는 원소 수: 앞선 x - 1 개. */
export const copiedBy = (n: number) => (n * (n - 1)) / 2;

const PW = 325;
const PH = 230;
const PY = 28;
const PX = [10, 345];
const ry = (r: number) => PY + 52 + r * 34;
const cx = (j: number) => 44 + j * 34;

/** k 번째 추가(0부터)의 진행 t. 복사 단계(0~0.5) 뒤에 새 원소가 들어온다. */
function frame(k: number, t: number, finished = false): string {
  const L = PX[0];
  const R = PX[1];
  let g =
    rect(L, PY, PW, PH, "panel", 8) +
    text(L + PW / 2, PY + 20, "var 읽기 전용 List += x", "h");
  g +=
    rect(R, PY, PW, PH, "panel", 8) +
    text(R + PW / 2, PY + 20, "buildList { add(x) }", "h");
  const last = finished ? N - 1 : k;
  for (let r = 0; r <= last; r++) {
    for (let j = 0; j <= r; j++) {
      const x = L + cx(j);
      if (finished || r < k)
        g += chip(x, ry(r), j + 1, finished && r === last ? "bluebox" : "off");
      else if (j === r) {
        if (t >= 0.5)
          g += chip(x, ry(r) - (1 - clamp((t - 0.5) / 0.5)) * 26, j + 1, "act");
      } else {
        const u = clamp(t / 0.5);
        const [px, py] = at(
          [
            [x, ry(r - 1)],
            [x, ry(r)],
          ],
          u
        );
        g += chip(px, py, j + 1, u >= 1 ? "bluebox" : "box");
      }
    }
  }
  const upto = finished ? N - 1 : k;
  for (let j = 0; j <= upto; j++) {
    if (!finished && j === k && t <= 0) continue;
    const u = !finished && j === k ? clamp(t / 0.5) : 1;
    g += chip(R + cx(j), ry(2) - (1 - u) * 26, j + 1, "bluebox");
  }
  const copied = finished
    ? copiedBy(N)
    : copiedBy(k) + Math.round(k * clamp(t / 0.5));
  g += text(
    L + PW / 2,
    PY + PH - 12,
    "복사한 원소 " + copied,
    "b" + (finished ? " hot" : "")
  );
  g += text(
    R + PW / 2,
    PY + PH - 12,
    "복사한 원소 0",
    "b" + (finished ? " hot" : "")
  );
  return g;
}

export const viz: NetViz = {
  title: "원소 5개를 하나씩 쌓으면",
  label:
    "읽기 전용 리스트에 += 로 쌓으면 매번 새 리스트로 복사하고 buildList 는 같은 리스트에 추가하는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const run = (ks: number[], caption: string): Scene => {
      const steps = ks.flatMap(k => frames(6, t => frame(k, t)));
      return { svg: steps[steps.length - 1], steps, stepMs: 130, caption };
    };
    return [
      run(
        [0, 1],
        "var 의 읽기 전용 리스트는 += 마다 새 리스트에 이전 원소를 복사하고, buildList 안에서는 같은 리스트에 add 합니다."
      ),
      run([2], "세 번째 추가에서는 원소 2개를 복사합니다."),
      run([3], "네 번째 추가에서는 원소 3개를 복사합니다."),
      run([4], "다섯 번째 추가에서는 원소 4개를 복사합니다."),
      {
        svg: frame(N - 1, 1, true),
        caption: "두 패널의 복사한 원소 카운터를 비교합니다.",
      },
    ];
  },
};
