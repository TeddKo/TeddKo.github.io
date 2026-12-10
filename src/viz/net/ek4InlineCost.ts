import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, clamp, frames } from "./ek4Util.ts";

export const CALLS = 3;
/** 호출 하나가 만드는 이동: 호출 지점과 함수 사이 왕복 1번, 함수와 람다 객체 사이(invoke) 왕복 1번. */
export const JUMPS_PER_CALL = 4;
/** 캡처하는 람다를 일반 호출로 넘기면 호출마다 객체 1개와 이동 4번. */
export const normalCost = (calls: number) => ({
  objects: calls,
  jumps: calls * JUMPS_PER_CALL,
});
/** inline 은 런타임 객체와 이동이 없고, 컴파일 때 호출 지점마다 본문이 복사된다. */
export const inlineCost = (calls: number) => ({
  objects: 0,
  jumps: 0,
  copies: calls,
});

const PW = 325;
const PH = 230;
const PY = 28;
const PX = [10, 345];
const bx = (k: number) => 8 + k * 104;
const BY = 56;
const park = (k: number): [number, number] => [bx(k) + 78, BY + 18];
const FN: [number, number] = [162, 156];

type Phase = { setup: number; comp: number; c: number; t: number };

/** 복사본 k 가 호출 지점에 도착한 정도(0~1). */
const arrive = (comp: number, k: number) => clamp((comp - k * 0.25) / 0.5);

function frame(p: Phase): string {
  const { setup, comp, c, t } = p;
  let g = "";
  ["일반 호출", "inline"].forEach((title, side) => {
    const px = PX[side];
    g +=
      rect(px, PY, PW, PH, "panel", 8) + text(px + PW / 2, PY + 20, title, "h");
    const fnY = 150 + (1 - clamp(setup)) * 20;
    g +=
      rect(px + 112, fnY, 100, 34, "box", 6) +
      text(px + 162, fnY + 21, "함수", "b");
    for (let k = 0; k < CALLS; k++) {
      const drop = clamp(setup * 2 - k * 0.5);
      const y = BY + (1 - drop) * 24;
      if (setup < 1 && drop <= 0) continue;
      const filled = side === 1 && arrive(comp, k) >= 1;
      if (filled) {
        g += rect(px + bx(k), y, 96, 26, "cmp", 6);
        g += rect(px + bx(k), y + 26, 96, 26, "cmp", 6);
        g += text(px + bx(k) + 8, y + 18, "본문", "sm b hot", "start");
        g += text(px + bx(k) + 8, y + 44, "람다", "sm b hot", "start");
      } else {
        g += rect(px + bx(k), y, 96, 36, "panel", 6);
        g += text(px + bx(k) + 8, y + 22, "호출 " + (k + 1), "sm mut", "start");
      }
    }
  });
  const l = PX[0];
  const r = PX[1];
  for (let k = 0; k < CALLS; k++) {
    const [qx, qy] = park(k);
    if (k < c) g += chip(l + qx, qy, "", "act", 8);
    if (k === c && t > 0 && c < CALLS) {
      g += chip(l + qx, qy, "", "act", 8);
      const [x, y] = at(
        [
          [bx(k) + 20, qy],
          [FN[0], FN[1] - 4],
          [qx, qy],
          [FN[0], FN[1] - 4],
          [bx(k) + 20, qy],
        ],
        t
      );
      g += chip(l + x, y, "", "bluebox", 6);
      const [ix, iy] = at(
        [
          [bx(k) + 14, qy - 4],
          [bx(k) + 82, qy + 16],
        ],
        t
      );
      g += chip(r + ix, iy, "", "bluebox", 6);
    }
  }
  const started = c < CALLS && t > 0 ? 1 : 0;
  const normal = normalCost(c + started);
  const jumps =
    normalCost(c).jumps + (c < CALLS ? Math.floor(t * JUMPS_PER_CALL) : 0);
  const inl = inlineCost(CALLS);
  const copied = inlineCost(
    Array.from({ length: CALLS }, (_, k) => arrive(comp, k)).filter(u => u >= 1)
      .length
  ).copies;
  g += text(
    l + PW / 2,
    PY + PH - 14,
    "객체 " + normal.objects + " · 점프 " + jumps,
    "b" + (normal.objects ? " hot" : "")
  );
  g += text(
    r + PW / 2,
    PY + PH - 14,
    "객체 " + inl.objects + " · 점프 " + inl.jumps,
    "b"
  );
  if (comp > 0)
    g += text(
      r + PW / 2,
      PY + PH - 36,
      "컴파일 때 본문 복사 " + copied,
      "b" + (copied ? " hot" : "")
    );
  for (let k = 0; k < CALLS; k++) {
    const u = arrive(comp, k);
    if (u > 0 && u < 1) {
      const [x, y] = at(
        [
          [FN[0], FN[1] - 4],
          [bx(k) + 48, BY + 20],
        ],
        u
      );
      g += chip(r + x, y, "", "bluebox", 9);
    }
  }
  return g;
}

export const viz: NetViz = {
  title: "캡처하는 람다를 넘기는 호출 세 번",
  label:
    "캡처하는 람다를 일반 호출로 넘기면 호출마다 객체를 만들고 함수와 람다로 이동하지만 inline 은 컴파일 때 호출 지점에 본문과 람다 본문이 복사되는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const mk = (
      n: number,
      ms: number,
      f: (t: number) => Phase,
      caption: string
    ): Scene => {
      const steps = frames(n, t => frame(f(t)));
      return { svg: steps[steps.length - 1], steps, stepMs: ms, caption };
    };
    const base = { setup: 1, comp: 1 };
    const run = (c: number) => (t: number) => ({ ...base, c, t });
    return [
      mk(
        4,
        130,
        t => ({ setup: t, comp: 0, c: 0, t: 0 }),
        "호출 지점 3곳이 같은 함수에 람다를 넘깁니다."
      ),
      mk(
        8,
        130,
        t => ({ setup: 1, comp: t, c: 0, t: 0 }),
        "컴파일할 때 inline 쪽은 함수 본문과 람다 본문을 호출 지점 세 곳에 복사합니다."
      ),
      mk(
        7,
        130,
        run(0),
        "일반 호출은 람다 객체를 만들고 함수를 거쳐 람다를 불러 돌아오지만, inline 은 호출 지점 안에서 바로 실행합니다."
      ),
      mk(
        7,
        130,
        run(1),
        "두 번째 호출에서도 일반 호출은 객체가 하나 더 생깁니다."
      ),
      mk(
        7,
        130,
        run(2),
        "세 번째 호출에서도 일반 호출만 객체와 점프가 쌓입니다."
      ),
      {
        svg: frame({ ...base, c: CALLS, t: 0 }),
        caption: "두 패널의 객체·점프 카운터를 비교합니다.",
      },
    ];
  },
};
