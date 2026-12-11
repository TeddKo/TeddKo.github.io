import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { hold, pos, scene, type Pt } from "./proctKit.ts";

type Item = { kind: "evt" | "long" | "res"; label: string; at: Pt };
type St = {
  proc: boolean;
  main: "idle" | "lit" | "busy";
  screen: boolean;
  gauge: number;
  anr: boolean;
  zygote: boolean;
  items: Item[];
  queue: boolean;
};

export const ANR_SECONDS = 5;
export const EVENTS = ["터치", "그리기", "콜백"];
const SLOT = (i: number): Pt => [162 - 58 * i, 130];
const MAIN_L = 290;
const MAIN_R = 420;
const MAIN_IN: Pt = [MAIN_L - 24, 130];
const MAIN_OUT: Pt = [MAIN_R + 24, 130];
const SCREEN_L = 540;

function draw(s: St): string {
  let g = "";
  if (s.zygote)
    g += rect(20, 100, 100, 60, "box") + text(70, 134, "Zygote", "b");
  if (s.queue) {
    g += text(104, 96, "이벤트 큐", "sm mut");
    for (let i = 0; i < 3; i++)
      g += rect(SLOT(i)[0] - 26, 112, 52, 36, "soft", 6);
  }
  if (s.proc) {
    g +=
      rect(s.queue ? 10 : 200, 20, s.queue ? 660 : 470, 245, "panel", 8) +
      text(s.queue ? 24 : 214, 42, "앱 프로세스", "h", "start");
    g +=
      rect(
        MAIN_L,
        105,
        130,
        50,
        s.main === "busy" ? "act" : s.main === "lit" ? "cmp" : "box"
      ) + text(355, 135, "메인 스레드", s.main === "busy" ? "b inv" : "b");
    g +=
      rect(SCREEN_L, 105, 100, 50, s.screen ? "cmp" : "box") +
      text(590, 135, "화면", "b");
    g +=
      rect(MAIN_L, 200, 170, 56, "box") +
      text(452, 216, "백그라운드 스레드", "sm b", "end");
    g +=
      text(555, 56, "입력 응답 대기", "sm mut") +
      rect(470, 62, 170, 10, "panel", 3) +
      text(640, 90, ANR_SECONDS + "초", "sm mut", "end");
    if (s.gauge > 0.02) g += rect(470, 62, 170 * s.gauge, 10, "act", 3);
  }
  if (s.anr)
    g += rect(480, 170, 130, 44, "cmp") + text(545, 198, "ANR", "h hot");
  const still = (it: Item) =>
    it.at[1] === 130 && EVENTS.some((_, i) => SLOT(i)[0] === it.at[0]);
  const ordered = [
    ...s.items.filter(still),
    ...s.items.filter(it => !still(it)),
  ];
  for (const it of ordered) {
    const [x, y] = it.at;
    const w = it.kind === "long" ? 60 : 46;
    g += rect(
      x - w / 2,
      y - 13,
      w,
      26,
      it.kind === "long" ? "act" : it.kind === "res" ? "bluebox" : "box",
      6
    );
    g += text(x, y + 4, it.label, it.kind === "evt" ? "sm b" : "sm b inv");
  }
  return g;
}

/** 이벤트 칩 하나가 큐 칸 → 메인 스레드 → 화면으로 지나는 순서(프레임 f 기준). */
const IN_F = 5;
const BUSY_F = 3;
const OUT_F = 5;
export const PASS_FRAMES = IN_F + BUSY_F + OUT_F;

export const viz: NetViz = {
  title: "Android 메인 스레드가 이벤트를 처리하는 길",
  label:
    "앱 프로세스와 메인 스레드가 생기고 이벤트 큐를 처리하다가, 오래 걸리는 작업이 메인에서 돌면 이벤트가 밀려 ANR 이 나고 백그라운드로 옮기면 풀리는 모습",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    let st: St = {
      proc: false,
      main: "idle",
      screen: false,
      gauge: 0,
      anr: false,
      zygote: true,
      items: [],
      queue: false,
    };
    const snap = (p: Partial<St> = {}) => draw((st = { ...st, ...p }));
    const rest = (n: number, p: Partial<St> = {}) =>
      hold(n, 0).map(() => snap(p));

    const s1 = [
      ...rest(2),
      ...tween(8, t => {
        const [x, y] = pos(
          [
            [134, 130],
            [236, 130],
          ],
          t
        );
        return snap({ items: [{ kind: "res", label: "복제", at: [x, y] }] });
      }),
      ...rest(2, { proc: true, items: [] }),
      ...rest(3, { main: "lit" }),
    ];

    const slots = (from: number) =>
      EVENTS.slice(from).map((label, i) => ({
        kind: "evt" as const,
        label,
        at: SLOT(from + i),
      }));
    const s2: string[] = [];
    {
      st = { ...st, zygote: false, queue: true, main: "idle" };
      const total = PASS_FRAMES + 4 * 2;
      for (let f = 1; f <= total; f++) {
        const items: Item[] = [];
        let lit = false;
        let screen = false;
        EVENTS.forEach((label, i) => {
          const k = f - 4 * i;
          if (k <= 0) items.push({ kind: "evt", label, at: SLOT(i) });
          else if (k <= IN_F)
            items.push({
              kind: "evt",
              label,
              at: pos([SLOT(i), MAIN_IN], k / IN_F),
            });
          else if (k <= IN_F + BUSY_F) lit = true;
          else if (k <= PASS_FRAMES) {
            items.push({
              kind: "evt",
              label,
              at: pos(
                [MAIN_OUT, [SCREEN_L - 24, 130]],
                (k - IN_F - BUSY_F) / OUT_F
              ),
            });
            if (k === PASS_FRAMES) screen = true;
          }
        });
        s2.push(snap({ items, main: lit ? "lit" : "idle", screen }));
      }
      s2.push(...rest(1, { items: [], screen: false }));
    }

    const s3: string[] = [];
    {
      s3.push(...rest(1, { screen: false, items: [] }));
      s3.push(
        ...tween(5, t =>
          snap({
            items: [
              {
                kind: "long",
                label: "긴 작업",
                at: pos([SLOT(0), MAIN_IN], t),
              },
            ],
          })
        )
      );
      s3.push(...rest(1, { items: [], main: "busy" }));
      const total = 24;
      for (let f = 1; f <= total; f++) {
        const n = Math.min(3, Math.floor(f / 6));
        s3.push(
          snap({
            items: EVENTS.slice(0, n).map((label, i) => ({
              kind: "evt" as const,
              label,
              at: SLOT(i),
            })),
            gauge: f < 6 ? 0 : (f - 5) / (total - 5),
          })
        );
      }
      s3.push(...rest(3, { anr: true }));
    }

    const s4: string[] = [];
    {
      s4.push(...rest(1, { anr: false, gauge: 0, items: slots(0) }));
      s4.push(
        ...tween(6, t =>
          snap({
            main: t === 1 ? "idle" : "busy",
            items: [
              ...slots(0),
              {
                kind: "long",
                label: "긴 작업",
                at: pos(
                  [
                    [320, 168],
                    [320, 240],
                  ],
                  t
                ),
              },
            ],
          })
        )
      );
      const bg: Item = { kind: "long", label: "긴 작업", at: [320, 240] };
      const total = PASS_FRAMES + 4 * 2;
      for (let f = 1; f <= total; f++) {
        const items: Item[] = [bg];
        let lit = false;
        let screen = false;
        EVENTS.forEach((label, i) => {
          const k = f - 4 * i;
          if (k <= 0) items.push({ kind: "evt", label, at: SLOT(i) });
          else if (k <= IN_F)
            items.push({
              kind: "evt",
              label,
              at: pos([SLOT(i), MAIN_IN], k / IN_F),
            });
          else if (k <= IN_F + BUSY_F) lit = true;
          else if (k <= PASS_FRAMES) {
            items.push({
              kind: "evt",
              label,
              at: pos(
                [MAIN_OUT, [SCREEN_L - 24, 130]],
                (k - IN_F - BUSY_F) / OUT_F
              ),
            });
            if (k === PASS_FRAMES) screen = true;
          }
        });
        s4.push(snap({ items, main: lit ? "lit" : "idle", screen }));
      }
      s4.push(
        ...tween(6, t =>
          snap({
            screen: false,
            items: [
              {
                kind: "res",
                label: "결과",
                at: pos(
                  [
                    [320, 240],
                    [320, 168],
                  ],
                  t
                ),
              },
            ],
          })
        )
      );
      s4.push(...rest(2, { items: [], main: "lit" }));
      s4.push(
        ...tween(5, t =>
          snap({
            main: "idle",
            items: [
              {
                kind: "res",
                label: "결과",
                at: pos([MAIN_OUT, [SCREEN_L - 24, 130]], t),
              },
            ],
          })
        )
      );
      s4.push(...rest(3, { items: [], screen: true }));
    }
    return [
      scene(
        s1,
        "Zygote 를 복제해 앱 프로세스가 만들어지고 메인 스레드가 하나 생깁니다."
      ),
      scene(s2, "메인 스레드는 큐의 이벤트를 하나씩 처리해 화면에 반영합니다."),
      scene(
        s3,
        "오래 걸리는 작업이 메인 스레드를 잡으면 이벤트가 쌓이고 응답 대기가 차올라 ANR 이 뜹니다."
      ),
      scene(
        s4,
        "작업을 백그라운드로 옮기면 큐가 풀리고, 결과만 메인 스레드로 돌아와 화면을 바꿉니다."
      ),
    ];
  },
};
