import { circle, rect, text, lerp, type NetViz } from "./svg.ts";
import {
  Board,
  laneLine,
  node,
  poly,
  refChip,
  sceneOf,
  tip,
  type P,
  type Parts,
} from "./gflCommon.ts";

const PW = 325;
const PX = [10, 345];
const PY = 30;
const PH = 212;
const YD = 112;
const YF = 192;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const at = (px: number, x: number, y: number): P => [px + x, y];

const D0 = (px: number) => at(px, 120, YD);
const F1 = (px: number): P => at(px, 165, YF);
const F2 = (px: number): P => at(px, 215, YF);
const M = (px: number) => at(px, 280, YD);
const lerpP = (a: P, b: P, t: number): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const above = (p: P): P => [p[0], p[1] - 24];
const below = (p: P): P => [p[0], p[1] + 24];

/** d0 에서 feature 의 두 커밋으로 이어지는 선과 점. */
function chain(px: number, ea = 1, p1 = 1, eb = 1, p2 = 1): Parts {
  const d0 = D0(px);
  const f1 = F1(px);
  const f2 = F2(px);
  const e1: P = lerpP(d0, f1, ea);
  const e2: P = lerpP(f1, f2, eb);
  return {
    lines: poly([d0, e1]) + poly([f1, e2]),
    nodes: node(...d0) + node(...f1, "c", p1) + node(...f2, "c", p2),
  };
}

const frame = (px: number, title: string): string =>
  rect(px, PY, PW, PH, "panel", 8) + text(px + PW / 2, PY + 22, title, "h");

const base =
  frame(PX[0], "fast-forward 로 합침") +
  frame(PX[1], "--no-ff 로 합침") +
  rect(130, 256, 14, 14, "box", 3) +
  text(150, 267, "merge 커밋", "sm mut", "start") +
  circle(260, 263, 7, "box") +
  text(272, 267, "커밋", "sm mut", "start") +
  rect(340, 254, 40, 18, "box", 4) +
  text(388, 267, "브랜치 이름표", "sm mut", "start");

/** feature/login 이름표가 d0 에서 F1, F2 로 커밋을 따라가는 위치. */
const featPos = (px: number, i: number): P =>
  i <= 4
    ? lerpP(below(D0(px)), below(F1(px)), clamp(i / 4))
    : lerpP(below(F1(px)), below(F2(px)), clamp((i - 6) / 3));

export const viz: NetViz = {
  title: "fast-forward 와 --no-ff 로 합친 뒤의 history",
  label:
    "feature/login 의 커밋 둘을 develop 에 fast-forward 로 합치면 develop 이름표만 옮겨 가 일렬이 되는 모습과 --no-ff 로 merge 커밋을 남기는 모습",
  W: 680,
  H: 280,
  scenes() {
    const b = new Board(base);
    const out = [];
    for (const px of PX) {
      b.set("ld-" + px, { chips: refChip(...above(D0(px)), "develop") });
      b.set("ll-" + px, {
        lines:
          laneLine(YF, px + 100, px + 318) +
          laneLine(YD, px + 100, px + 120, "wire ink"),
      });
    }
    const s1 = b.play(12, (_p, i) => {
      const r: Record<string, Parts> = {};
      for (const px of PX) {
        r["g-" + px] = chain(
          px,
          clamp(i / 4),
          clamp((i - 4) / 2),
          clamp((i - 6) / 3),
          clamp((i - 9) / 2)
        );
        r["lf-" + px] = { chips: refChip(...featPos(px, i), "feature/login") };
      }
      return r;
    });
    out.push(
      sceneOf("develop 에서 갈라진 feature/login 에 커밋 두 개가 쌓입니다.", s1)
    );

    const [l, r] = PX;
    const walk: P[] = [above(D0(l)), above(F1(l)), above(F2(l))];
    const s2 = b.play(12, (_p, i) => {
      const t = clamp(i / 9);
      const pop = clamp((i - 9) / 3);
      const m = M(r);
      return {
        ["ld-" + l]: { chips: refChip(...tip(walk, t), "develop") },
        ["ld-" + r]: {
          chips: refChip(...lerpP(above(D0(r)), above(m), t), "develop"),
        },
        "x-1": {
          lines:
            poly([D0(r), lerpP(D0(r), m, t)]) +
            poly([F2(r), lerpP(F2(r), m, t)], "wire dash"),
          nodes: node(...m, "m", pop),
        },
      };
    });
    out.push(
      sceneOf(
        "왼쪽은 새 커밋 없이 develop 이름표만 feature/login 끝 커밋으로 옮겨 가고, 오른쪽은 merge 커밋이 생기며 develop 이름표가 그리로 옮겨 갑니다.",
        s2
      )
    );

    const s3 = b.play(6, (_p, i) => {
      const o: Record<string, Parts | null> = {};
      for (const px of PX) {
        const f = F2(px);
        const p = below(f);
        o["lf-" + px] =
          i >= 6
            ? null
            : {
                chips: refChip(
                  p[0] + 10 * i,
                  p[1] + 1.5 * i,
                  "feature/login",
                  i >= 1
                ),
              };
        o["ll-" + px] = {
          lines:
            laneLine(YD, px + 100, px + 120, "wire ink") +
            (i < 3 ? laneLine(YF, px + 100, px + 318) : ""),
        };
      }
      return o;
    });
    out.push(
      sceneOf("feature/login 이름표를 지워도 커밋은 그대로 남습니다.", s3)
    );

    const s4 = b.play(8, (_p, i) => {
      const t = clamp(i / 6);
      const cx = r + 190;
      const w = 86 * t;
      return {
        "n-0": {
          chips: text(l + 175, 232, "기능 브랜치 흔적 없음", "sm b", "middle"),
        },
        "x-2": { lines: rect(cx - w / 2, 172, w, 40, "cmp", 8) },
        "n-1": {
          chips:
            t >= 1
              ? text(r + 190, 232, "한 기능의 커밋 묶음", "sm b", "middle")
              : "",
        },
      };
    });
    out.push(
      sceneOf(
        "왼쪽은 한 줄이 되어 기능 경계가 안 보이고, 오른쪽은 커밋 둘이 갈래로 남습니다.",
        s4
      )
    );
    out.forEach(s => (s.stepMs = 145));
    return out;
  },
};
