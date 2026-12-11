import { circle, rect, text, type NetViz } from "./svg.ts";
import {
  Board,
  laneLabel,
  laneLine,
  node,
  poly,
  sceneOf,
  tagChip,
  tip,
  token,
  upto,
  type P,
} from "./gflCommon.ts";

const YM = 60;
const YR = 140;
const YD = 220;
const X0 = 128;
const X1 = 668;
const M0: P = [170, YM];
const D1: P = [170, YD];
const R1: P = [260, YR];
const R2: P = [330, YR];
const N1: P = [260, YD];
const N2: P = [330, YD];
const MM: P = [430, YM];
const MD: P = [430, YD];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const base =
  circle(138, 258, 7, "box") +
  text(150, 262, "커밋", "sm mut", "start") +
  circle(212, 258, 7, "bluebox") +
  text(224, 262, "다음 릴리스 기능", "sm mut", "start") +
  rect(340, 251, 14, 14, "box", 3) +
  text(360, 262, "merge 커밋", "sm mut", "start") +
  circle(470, 258, 5, "act") +
  text(480, 262, "합쳐지는 변경", "sm mut", "start");

export const viz: NetViz = {
  title: "release 브랜치가 열려 있는 동안",
  label:
    "develop 에서 release/1.0 이 갈라지고, release/1.0 은 main 과 develop 에 합쳐지며 develop 은 다음 기능 커밋을 계속 받는 과정",
  W: 680,
  H: 272,
  scenes() {
    const b = new Board(base);
    const out = [];
    b.set("lab", {
      chips:
        laneLabel(YM, "main") +
        laneLabel(YR, "release/1.0") +
        laneLabel(YD, "develop"),
    });
    b.set("lane", {
      lines:
        laneLine(YR, X0, X1) +
        laneLine(YM, X0, M0[0], "wire ink") +
        laneLine(YD, X0, D1[0], "wire ink"),
      nodes: node(...M0) + node(...D1),
    });

    const R: P[] = [D1, R1];
    let s = b.play(10, (_p, i) => {
      const f = clamp(i / 7);
      return {
        "e-r1": {
          lines: poly(upto(R, f), "wire blue"),
          nodes: node(...R1, "c", clamp((i - 7) / 3)),
        },
        tok: f < 1 ? { chips: token(...tip(R, f)) } : null,
      };
    });
    out.push(sceneOf("develop 에서 release/1.0 이 갈라져 나옵니다.", s));

    s = b.play(11, (_p, i) => {
      const f = clamp(i / 8);
      const pop = clamp((i - 8) / 3);
      const dev: P[] = [D1, N1, N2];
      return {
        "e-r2": {
          lines: poly(upto([R1, R2], f), "wire blue"),
          nodes: node(...R2, "c", pop),
        },
        "e-n": {
          lines: poly(upto(dev, f)),
          nodes: (f >= 0.5 ? node(...N1, "n") : "") + node(...N2, "n", pop),
        },
      };
    });
    out.push(
      sceneOf(
        "release/1.0 에는 마무리 커밋이, develop 에는 다음 릴리스 기능 커밋이 쌓입니다.",
        s
      )
    );

    const toMain: P[] = [R2, MM];
    s = b.play(14, (_p, i) => {
      const f = clamp(i / 8);
      return {
        "e-m": {
          lines: poly(upto([M0, MM], f)) + poly(upto(toMain, f), "wire dash"),
          nodes: node(...MM, "m", clamp((i - 8) / 2)),
          chips: tagChip(MM[0], MM[1], "v1.0", clamp((i - 10) / 4)),
        },
        tok: f < 1 ? { chips: token(...tip(toMain, f)) } : null,
      };
    });
    out.push(
      sceneOf(
        "release/1.0 이 main 에 --no-ff 로 합쳐지고 v1.0 태그가 붙습니다.",
        s
      )
    );

    const toDev: P[] = [R2, MD];
    s = b.play(11, (_p, i) => {
      const f = clamp(i / 8);
      return {
        "e-d": {
          lines: poly(upto([N2, MD], f)) + poly(upto(toDev, f), "wire dash"),
          nodes: node(...MD, "m", clamp((i - 8) / 3)),
        },
        tok: f < 1 ? { chips: token(...tip(toDev, f)) } : null,
      };
    });
    out.push(
      sceneOf(
        "release/1.0 이 develop 에도 합쳐져 마무리 수정이 develop 에 들어옵니다.",
        s
      )
    );
    out.forEach(x => (x.stepMs = 110));
    return out;
  },
};
