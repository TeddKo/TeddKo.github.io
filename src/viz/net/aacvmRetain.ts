import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { at, chip, fade, type Mode, type P } from "./aacvmKit.ts";

const CHIP: P = [60, 96];
const STORE: P = [440, 96];
const CW = 180;
const CH = 40;

type St = {
  head: string;
  comp: "on" | "off" | "gone";
  compLabel: string;
  slot: { mode: Mode; o: number; y?: number; label?: string } | null;
  store: { mode: Mode; o: number; label?: string } | null;
  link: boolean;
  dot: P | null;
  effect: boolean;
  note: string;
};

function draw(s: St): string {
  let g = text(340, 22, s.head, "b");
  g += rect(20, 40, 260, 170, s.comp === "on" ? "cmp" : "off", 8);
  g += text(150, 62, s.compLabel, s.comp === "on" ? "b sm" : "mut sm");
  g += rect(400, 40, 260, 170, "panel", 8);
  g += text(530, 62, "RetainedValuesStore", "mono sm mut");
  g += rect(440, 160, 180, 36, s.effect ? "cmp" : "soft", 6);
  g += text(530, 182, "RetainedEffect", s.effect ? "mono sm b" : "mono sm mut");
  if (s.link) g += line(240, 116, 440, 116, "wire dash");
  if (s.slot)
    g += fade(
      s.slot.o,
      chip(
        CHIP[0],
        s.slot.y ?? CHIP[1],
        CW,
        CH,
        s.slot.label ?? "ExoPlayer #1",
        s.slot.mode
      )
    );
  if (s.store)
    g += fade(
      s.store.o,
      chip(
        STORE[0],
        STORE[1],
        CW,
        CH,
        s.store.label ?? "ExoPlayer #1",
        s.store.mode
      )
    );
  if (s.dot) g += circle(s.dot[0], s.dot[1], 6, "act");
  g += text(340, 236, s.note, "mono sm hot");
  return g;
}

const base: St = {
  head: "",
  comp: "on",
  compLabel: "컴포지션",
  slot: { mode: "act", o: 1 },
  store: { mode: "act", o: 1 },
  link: true,
  dot: null,
  effect: false,
  note: "",
};

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 70,
  caption,
});

const C1: P = [CHIP[0] + CW, CHIP[1] + CH / 2];
const S1: P = [STORE[0], STORE[1] + CH / 2];

export const viz: NetViz = {
  title: "retain 한 값이 구성 변경을 넘는 과정",
  label:
    "retain 값이 컴포지션 위치와 RetainedValuesStore 에 함께 저장되어 구성 변경 중 store 에 남고, 새 컴포지션이 같은 인스턴스를 되찾으며, 쓰이지 않으면 retired 되어 onRetire 가 실행되는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const s1: string[] = [];
    tween(5, f =>
      s1.push(
        draw({
          ...base,
          head: "retain 첫 실행",
          note: "retain { }",
          slot: { mode: "act", o: f, y: CHIP[1] - 24 * (1 - f) },
          store: null,
          link: false,
        })
      )
    );
    tween(6, f =>
      s1.push(
        draw({
          ...base,
          head: "retain 첫 실행",
          note: "retain { }",
          store: { mode: "act", o: f >= 1 ? 1 : 0 },
          link: false,
          dot: f >= 1 ? null : at(C1, S1, f),
        })
      )
    );
    s1.push(draw({ ...base, head: "retain 첫 실행", note: "retain { }" }));
    out.push(sc("값이 컴포지션 위치에 놓이고 store 에도 복사됩니다.", s1));
    out.push(
      sc(
        "구성 변경으로 컴포지션이 사라져도 store 의 값은 그대로 남습니다.",
        tween(10, f =>
          draw({
            ...base,
            head: "구성 변경",
            comp: f >= 0.6 ? "off" : "on",
            slot: f >= 0.6 ? null : { mode: "act", o: 1 - f * 0.9 },
            link: f < 0.4,
          })
        )
      )
    );
    out.push(
      sc(
        "새 컴포지션이 같은 위치에서 retain 을 부르면 같은 인스턴스를 되찾습니다.",
        [
          ...tween(7, f =>
            draw({
              ...base,
              head: "새 컴포지션",
              compLabel: "새 컴포지션",
              slot: null,
              link: false,
              dot: at(S1, C1, f),
            })
          ),
          draw({
            ...base,
            head: "새 컴포지션",
            compLabel: "새 컴포지션",
            note: "===",
          }),
          draw({
            ...base,
            head: "새 컴포지션",
            compLabel: "새 컴포지션",
            note: "===",
          }),
        ]
      )
    );
    const panel = (over: Partial<St>): St => ({
      ...base,
      head: "접히는 패널",
      compLabel: "접히는 패널",
      ...over,
    });
    out.push(
      sc(
        "별도 store 를 설치하면 패널이 접히는 동안에도 값이 store 에 남습니다.",
        [
          ...tween(6, f =>
            draw(
              panel({
                comp: f >= 0.5 ? "off" : "on",
                compLabel: f >= 0.5 ? "접힘" : "접히는 패널",
                slot: f >= 0.5 ? null : { mode: "act", o: 1 - f },
                link: f < 0.4,
              })
            )
          ),
          ...tween(3, () =>
            draw(
              panel({ comp: "off", compLabel: "접힘", slot: null, link: false })
            )
          ),
          ...tween(6, f =>
            draw(
              panel({
                head: "다시 펼침",
                slot: null,
                link: false,
                dot: at(S1, C1, f),
              })
            )
          ),
          draw(panel({ head: "다시 펼침" })),
        ]
      )
    );
    out.push(
      sc(
        "컴포지션을 떠나 쓰이지 않게 되면 값이 회색 retired 로 바뀝니다.",
        tween(10, f =>
          draw({
            ...base,
            head: "컴포지션 이탈",
            compLabel: "새 컴포지션",
            comp: f >= 0.3 ? "off" : "on",
            slot: f >= 0.3 ? null : { mode: "act", o: 1 - f },
            link: f < 0.3,
            store: {
              mode: f >= 0.7 ? "off" : f >= 0.5 ? "cmp" : "act",
              o: 1,
              label: f >= 0.7 ? "retired" : "ExoPlayer #1",
            },
          })
        )
      )
    );
    out.push(
      sc("RetainedEffect 의 onRetire 가 실행되어 값을 정리합니다.", [
        ...tween(7, f =>
          draw({
            ...base,
            head: "정리",
            compLabel: "새 컴포지션",
            comp: "off",
            slot: null,
            link: false,
            store: { mode: "off", o: 1, label: "retired" },
            effect: f >= 0.5,
            dot:
              f >= 0.5 ? null : at([530, STORE[1] + CH], [530, 160], f / 0.5),
          })
        ),
        ...tween(5, f =>
          draw({
            ...base,
            head: "정리",
            compLabel: "새 컴포지션",
            comp: "off",
            slot: null,
            link: false,
            store: { mode: "off", o: 1 - f, label: "retired" },
            effect: true,
            note: "onRetire { release() }",
          })
        ),
      ])
    );
    return out;
  },
};
