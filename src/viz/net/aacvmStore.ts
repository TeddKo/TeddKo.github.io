import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { chip, fade } from "./aacvmKit.ts";

/** ON_DESTROY 에서 구성 변경이 아닐 때만 ViewModelStore 를 비운다. */
export function clearsStore(event: string, changingConfigurations: boolean) {
  return event === "ON_DESTROY" && !changingConfigurations;
}

const A = 35;
const MID = 253;
const B = 475;
const SY = 108;
const SW = 176;

type Ev = { x: number; label: string; mode: "cmp" | "act" | "off" } | null;

type St = {
  head: string;
  flag: string;
  note: string;
  aOn: boolean;
  b: number;
  sx: number;
  vm: number;
  drop: number;
  ev: Ev;
};

function draw(s: St): string {
  let g = text(340, 22, s.head, "b");
  g +=
    rect(20, 50, 200, 150, s.aOn ? "cmp" : "off", 8) +
    text(120, 72, "Activity A", s.aOn ? "b sm" : "mut sm");
  g +=
    rect(250, 50, 180, 150, "panel", 8) +
    text(340, 72, "NonConfigurationInstances", "mono sm mut");
  g += rect(460, 50, 200, 150, "soft", 8);
  g += fade(
    s.b,
    rect(460, 50, 200, 150, s.vm < 1 ? "cmp" : "off", 8) +
      text(560, 72, "Activity B", s.vm < 1 ? "b sm" : "mut sm")
  );
  if (s.sx >= 0) {
    g += rect(s.sx, SY, SW, 72, "box", 6);
    g += text(s.sx + SW / 2, SY + 64, "ViewModelStore", "mono sm");
    for (const k of [0, 1])
      g += fade(
        Math.min(1, s.drop * 2),
        chip(
          s.sx + 6 + k * 84,
          SY + 8 - (1 - s.drop) * 24,
          80,
          32,
          s.vm >= 1 ? "onCleared()" : `ViewModel ${k + 1}`,
          s.vm >= 0.5 ? "off" : "act"
        )
      );
  }
  if (s.ev) g += chip(s.ev.x - 48, 128, 96, 26, s.ev.label, s.ev.mode, true);
  g += text(340, 222, s.note, "mono sm hot");
  g += text(340, 244, s.flag, "b sm mut");
  return g;
}

const base: St = {
  head: "",
  flag: "",
  note: "",
  aOn: true,
  b: 0,
  sx: A,
  vm: 0,
  drop: 1,
  ev: null,
};

const scene = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 90,
  caption,
});

const CHANGING = "isChangingConfigurations true";

export const viz: NetViz = {
  title: "구성 변경을 넘기는 ViewModelStore",
  label:
    "구성 변경 때 Activity 가 ViewModelStore 를 NonConfigurationInstances 에 맡겼다가 새 Activity 인스턴스가 되찾고, 구성 변경 중 ON_DESTROY 의 clear 는 막히며 구성 변경이 아닌 ON_DESTROY 에서만 onCleared 가 호출되는 과정",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    const held = clearsStore("ON_DESTROY", true);
    const cleared = clearsStore("ON_DESTROY", false);
    const blocked = (ev: Ev, f: number): St => ({
      ...base,
      head: "구성 변경 중 ON_DESTROY",
      flag: CHANGING,
      aOn: false,
      sx: MID,
      note: held ? "viewModelStore.clear()" : f >= 0.6 ? "clear() 막힘" : "",
      ev,
    });
    return [
      scene(
        "Activity A 의 ViewModelStore 안에 ViewModel 들이 만들어져 있습니다.",
        tween(8, f => draw({ ...base, head: "Activity A 실행 중", drop: f }))
      ),
      scene(
        "회전하면 Activity A 는 사라지지만, ViewModelStore 는 프레임워크가 쥔 객체에 실려 나갑니다.",
        tween(10, f =>
          draw({
            ...base,
            head: "구성 변경 (회전)",
            note: "onRetainNonConfigurationInstance",
            flag: CHANGING,
            aOn: f < 0.5,
            sx: lerp(A, MID, f),
          })
        )
      ),
      scene(
        "구성 변경 중에는 ON_DESTROY 가 와도 clear() 가 막혀 ViewModel 이 그대로입니다.",
        [
          ...tween(4, f =>
            draw(
              blocked(
                { x: lerp(60, 120, f), label: "ON_DESTROY", mode: "cmp" },
                0
              )
            )
          ),
          ...tween(6, f =>
            draw(
              blocked(
                { x: lerp(120, 200, f), label: "clear()", mode: "act" },
                0
              )
            )
          ),
          ...tween(5, f =>
            draw(
              blocked(
                { x: lerp(200, 120, f), label: "clear()", mode: "off" },
                f
              )
            )
          ),
        ]
      ),
      scene(
        "새 Activity 인스턴스가 lastNonConfigurationInstance 에서 같은 ViewModelStore 를 꺼냅니다.",
        [
          ...tween(4, f =>
            draw({
              ...base,
              head: "새 Activity 인스턴스 생성",
              flag: CHANGING,
              aOn: false,
              b: f,
              sx: MID,
            })
          ),
          ...tween(10, f =>
            draw({
              ...base,
              head: "ViewModelStore 가 필요해지는 시점",
              note: "lastNonConfigurationInstance",
              flag: CHANGING,
              aOn: false,
              b: 1,
              sx: lerp(MID, B, f),
            })
          ),
        ]
      ),
      scene(
        "구성 변경이 아닌 ON_DESTROY 에서만 clear() 가 불려 담긴 모든 ViewModel 의 onCleared() 가 실행됩니다.",
        tween(10, f =>
          draw({
            ...base,
            head: "사용자가 종료 · ON_DESTROY",
            note: cleared && f >= 0.4 ? "viewModelStore.clear()" : "",
            flag: "isChangingConfigurations false",
            aOn: false,
            b: 1,
            sx: B,
            vm: !cleared ? 0 : f >= 0.8 ? 1 : f >= 0.4 ? 0.5 : 0,
          })
        )
      ),
    ];
  },
};
