import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { at, chip, fade, type Mode, type P } from "./aacvmKit.ts";

export const HOLDERS = ["remember", "retain", "rememberSaveable", "ViewModel"];
export const EVENTS = [
  "재컴포지션",
  "컴포지션 이탈",
  "구성 변경",
  "프로세스 종료",
] as const;

/** 이벤트 뒤에 값이 살아 있는지. 컴포지션 이탈은 retain 이 retired, rememberSaveable 이 SaveableStateHolder 없이 소실, ViewModel 은 owner 가 살아 있어 유지. rememberSaveable 은 복원된 동등 객체, ViewModel 은 인스턴스가 아니라 SavedStateHandle 값만 복원되므로 프로세스 종료 칸은 rememberSaveable 만 true. */
export const SURVIVES: Record<(typeof EVENTS)[number], boolean[]> = {
  재컴포지션: [true, true, true, true],
  "컴포지션 이탈": [false, false, false, true],
  "구성 변경": [false, true, true, true],
  "프로세스 종료": [false, false, true, false],
};

const RY = [64, 116, 168, 220];
const CX = 150;
const CW = 130;
const BX = 490;
const BW = 160;

type Cell = { mode: Mode | "none"; label: string; o?: number };
type St = {
  ev: string;
  evK: number;
  proc: boolean;
  cells: Cell[];
  bundle: boolean[];
  dots: P[];
  scan: number;
};

function draw(s: St): string {
  let g = rect(8, 40, 300, 244, s.proc ? "panel" : "off", 8);
  if (s.scan >= 0) g += rect(14, RY[s.scan] - 4, 288, 42, "soft", 6);
  g += rect(470, 40, 200, 244, "panel", 8);
  g += text(570, 58, "Bundle", "sm mut");
  if (s.ev && s.evK > 0)
    g += chip(lerp(16, 150, s.evK), 6, 112, 24, s.ev, "cmp");
  HOLDERS.forEach((h, i) => {
    g += text(16, RY[i] + 21, h, "mono sm mut", "start");
    const c = s.cells[i];
    if (c.mode !== "none")
      g += fade(c.o ?? 1, chip(CX + 12, RY[i], CW, 34, c.label, c.mode));
    if (s.bundle[i])
      g += chip(
        BX,
        RY[i],
        BW,
        34,
        i === 2 ? "저장된 값" : "SavedStateHandle 값",
        "blue"
      );
  });
  s.dots.forEach(
    d => (g += `<circle cx="${d[0]}" cy="${d[1]}" r="6" class="act" />`)
  );
  return g;
}

const on = (label: string): Cell => ({ mode: "act", label });
const lost: Cell = { mode: "off", label: "소실" };
const fresh: Cell = { mode: "box", label: "초기값" };
const retired: Cell = { mode: "off", label: "retired" };

const base = (): St => ({
  ev: "",
  evK: 0,
  proc: true,
  cells: [on("값 #1"), on("값 #1"), on("값 #1"), on("VM #1")],
  bundle: [false, false, false, false],
  dots: [],
  scan: -1,
});

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 60,
  caption,
});

const MAIN = (i: number): P => [CX + 12 + CW, RY[i] + 17];
const BUN = (i: number): P => [BX, RY[i] + 17];

export const viz: NetViz = {
  title: "값이 이벤트를 넘어 남는 범위",
  label:
    "remember, retain, rememberSaveable, ViewModel 의 값이 재컴포지션, 컴포지션 이탈, 구성 변경, 프로세스 종료를 지나며 소실되거나 같은 인스턴스, 복원된 동등 객체, SavedStateHandle 값으로 남는 과정",
  W: 680,
  H: 296,
  scenes(): Scene[] {
    const out: Scene[] = [];
    out.push(
      sc(
        "네 가지 방식이 같은 값을 하나씩 들고 시작합니다.",
        tween(6, f => {
          const s = base();
          s.cells = s.cells.map(c => ({ ...c, o: f }));
          return draw(s);
        })
      )
    );
    out.push(
      sc(
        "재컴포지션이 훑고 지나가도 값은 그대로이고, ViewModel 은 컴포지션과 무관합니다.",
        tween(10, f => {
          const s = base();
          s.ev = EVENTS[0];
          s.evK = Math.min(1, f * 2.5);
          s.scan =
            f < 0.4 ? -1 : Math.min(2, Math.floor(((f - 0.4) / 0.6) * 3));
          if (s.scan >= 0)
            s.cells[s.scan] = { ...s.cells[s.scan], mode: "cmp" };
          return draw(s);
        })
      )
    );
    const lv: string[] = [];
    const ev1 = EVENTS[1];
    tween(5, f => {
      const s = base();
      s.ev = ev1;
      s.evK = f;
      lv.push(draw(s));
    });
    tween(9, f => {
      const s = base();
      s.ev = ev1;
      s.evK = 1;
      s.cells = s.cells.map((c, i) =>
        SURVIVES[ev1][i] || f < 0.2 + i * 0.25 ? c : i === 1 ? retired : lost
      );
      lv.push(draw(s));
    });
    out.push(
      sc(
        "컴포지션을 떠나면 remember 는 소실, retain 은 retired, rememberSaveable 은 SaveableStateHolder 가 없으면 소실, ViewModel 은 유지입니다.",
        lv
      )
    );
    const cc: string[] = [];
    const ev2 = EVENTS[2];
    const afterCc = (): St => {
      const s = base();
      s.ev = ev2;
      s.evK = 1;
      s.cells = [fresh, on("값 #1"), on("값 #2 (==)"), on("VM #1")].map(
        (c, i) => (SURVIVES[ev2][i] ? c : fresh)
      );
      return s;
    };
    tween(5, f => {
      const s = base();
      s.ev = ev2;
      s.evK = f;
      cc.push(draw(s));
    });
    tween(6, f => {
      const s = afterCc();
      s.cells[0] = f < 0.5 ? lost : fresh;
      s.cells[2] = {
        mode: "act",
        label: f < 0.5 ? "값 #1" : "값 #2 (==)",
        o: 0.3 + Math.abs(f - 0.5) * 1.4,
      };
      s.dots = [at(MAIN(2), BUN(2), Math.sin(f * Math.PI))];
      if (f >= 1) s.dots = [];
      cc.push(draw(s));
    });
    cc.push(draw(afterCc()), draw(afterCc()));
    out.push(
      sc(
        "구성 변경에서 remember 는 초기값으로 돌아가고, retain 과 ViewModel 은 같은 인스턴스, rememberSaveable 은 복원된 동등 객체가 됩니다.",
        cc
      )
    );
    const pd: string[] = [];
    const ev3 = EVENTS[3];
    const before = (): St => {
      const s = afterCc();
      s.evK = 1;
      s.ev = "백그라운드";
      return s;
    };
    tween(5, f => {
      const s = before();
      s.evK = f;
      pd.push(draw(s));
    });
    tween(6, f => {
      const s = before();
      s.dots = [2, 3].map(row => at(MAIN(row), BUN(row), f));
      s.bundle = [false, false, f >= 1, f >= 1];
      pd.push(draw(s));
    });
    tween(4, f => {
      const s = before();
      s.bundle = [false, false, true, true];
      s.ev = ev3;
      s.evK = f;
      pd.push(draw(s));
    });
    tween(5, f => {
      const s = before();
      s.bundle = [false, false, true, true];
      s.ev = ev3;
      if (f >= 0.5) {
        s.proc = false;
        s.cells = [lost, lost, lost, lost];
      }
      pd.push(draw(s));
    });
    out.push(
      sc(
        "백그라운드에서 Bundle 에 저장된 값만 프로세스 종료 뒤에 남습니다.",
        pd
      )
    );
    const rs: string[] = [];
    const dead = (): St => {
      const s = before();
      s.ev = "프로세스 재시작";
      s.proc = false;
      s.cells = [lost, lost, lost, lost];
      s.bundle = [false, false, true, true];
      return s;
    };
    tween(4, f => {
      const s = dead();
      s.proc = f >= 0.5;
      rs.push(draw(s));
    });
    const restored = SURVIVES[ev3];
    const result = (): Cell[] =>
      restored.map((ok, i) =>
        ok ? on("값 #3 (==)") : i === 3 ? on("VM #2 + 값") : fresh
      );
    tween(6, f => {
      const s = dead();
      s.proc = true;
      s.cells = result().map((c, i) =>
        restored[i] ? { mode: "none", label: "" } : { ...c, o: f }
      );
      s.dots = [2, 3].map(row => at(BUN(row), MAIN(row), f));
      rs.push(draw(s));
    });
    const last = dead();
    last.proc = true;
    last.cells = result();
    rs.push(draw(last), draw(last));
    out.push(
      sc(
        "새 프로세스에서 remember 와 retain 은 초기값부터 시작하고, rememberSaveable 은 저장된 값으로 복원되며 새 ViewModel 은 SavedStateHandle 값만 받습니다.",
        rs
      )
    );
    return out;
  },
};
