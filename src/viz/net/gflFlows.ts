import { arrow, circle, line, rect, text, lerp, type NetViz } from "./svg.ts";
import {
  Board,
  laneLabel,
  laneLine,
  node,
  poly,
  refChip,
  sceneOf,
  tagChip,
  tip,
  token,
  upto,
  type P,
  type Parts,
} from "./gflCommon.ts";

const X0 = 128;
const X1 = 668;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ph = (t: number, start: number, len: number) => clamp((t - start) / len);
const mix = (a: P, b: P, f: number): P => [
  lerp(a[0], b[0], f),
  lerp(a[1], b[1], f),
];
const below = (p: P): P => [p[0], p[1] + 24];

const legendRow = (items: [string, string][]): string => {
  let x = 128;
  let g = "";
  for (const [kind, label] of items) {
    if (kind === "c") g += circle(x + 7, 284, 7, "box");
    else if (kind === "m") g += rect(x, 277, 14, 14, "box", 3);
    else if (kind === "t") g += circle(x + 5, 284, 5, "act");
    else if (kind === "bug") g += circle(x + 7, 284, 7, "cmp");
    else g += rect(x - 4, 275, 30, 18, "box", 4);
    g += text(x + (kind === "chip" ? 32 : 24), 288, label, "sm mut", "start");
    x += 24 + label.length * 9 + 30;
  }
  return g;
};

/** 장면 1: GitHub Flow. 짧은 이름 브랜치가 push, PR, 리뷰, 머지를 거쳐 main 에 합쳐지고 이름표가 지워진다. */
const GH = {
  YM: 70,
  YB: 165,
  m1: [215, 70] as P,
  c1: [275, 165] as P,
  c2: [335, 165] as P,
  M: [480, 70] as P,
  pr: [408, 118] as P,
  rv: [430, 205] as P,
  remote: 584,
};
const ghEnd: P = [472, 78];
const ghStart: P = [343, 157];
const PH = [4, 3, 5, 3, 5, 6, 5];
const PS = PH.reduce<number[]>((a, v) => [...a, a[a.length - 1] + v], [0]);

function github(t: number): Record<string, Parts> {
  const { m1, c1, c2, M } = GH;
  const fa = ph(t, PS[0], PH[0]);
  const fb = ph(t, PS[1], PH[1]);
  const fp = ph(t, PS[2], PH[2]);
  const fr = ph(t, PS[3], PH[3]);
  const fv = ph(t, PS[4], PH[4]);
  const fm = ph(t, PS[5], PH[5]);
  const fd = ph(t, PS[6], PH[6]);
  const branchTip: P = fb > 0 ? mix(c1, c2, fb) : mix(m1, c1, fa);
  const chipP = below(branchTip);
  const approved = fv >= 1;
  const merged = fm >= 1;
  const pushTok: P = mix(c2, [GH.remote, GH.YB], fp);
  const rvTok: P = mix(
    [GH.rv[0], GH.rv[1] - 9],
    [GH.pr[0] - 6, GH.pr[1] + 9],
    fv
  );
  const mergeTok: P = mix(ghStart, ghEnd, fm);
  const arrowEnd: P = mix(ghStart, ghEnd, fr);
  const dashArrow = fr > 0 ? arrow(...ghStart, ...arrowEnd, "wire dash") : "";
  const chipGone = fd >= 1;
  const drift: P = [chipP[0] + 12 * fd * 5, chipP[1] + 4 * fd];
  return {
    lane: {
      lines:
        laneLine(GH.YM, X0, m1[0], "wire ink") +
        poly([m1, mix(m1, M, fm)], "wire ink") +
        poly(upto([m1, c1], fa), "wire blue") +
        poly(upto([c1, c2], fb), "wire blue"),
      nodes:
        node(160, GH.YM) +
        node(...m1) +
        node(...c1, "c", ph(t, PS[0] + 3, 1)) +
        node(...c2, "c", ph(t, PS[1] + 2, 1)) +
        rect(GH.remote, 138, 84, 54, "box", 6) +
        (fp >= 1
          ? circle(GH.remote + 24, 156, 6, "box") +
            circle(GH.remote + 56, 156, 6, "box")
          : "") +
        (fm >= 0.8 ? node(...M, "m", ph(fm, 0.8, 0.2)) : ""),
      chips:
        text(GH.remote + 42, 182, "원격 저장소", "sm b") +
        (fp > 0 && fp < 1 ? token(...pushTok) : "") +
        dashArrow +
        (fr >= 1 && !merged
          ? rect(
              GH.pr[0] - 24,
              GH.pr[1] - 9,
              48,
              18,
              approved ? "cmp" : "box",
              4
            ) + text(GH.pr[0], GH.pr[1] + 4, "PR", "sm b")
          : "") +
        (fr >= 1 && !merged
          ? rect(GH.rv[0] - 26, GH.rv[1] - 9, 52, 18, "box", 4) +
            text(GH.rv[0], GH.rv[1] + 4, "리뷰어", "sm b")
          : "") +
        (fv > 0 && fv < 1 ? token(...rvTok) : "") +
        (fm > 0 && fm < 1 ? token(...mergeTok) : "") +
        (chipGone
          ? ""
          : refChip(...(fd > 0 ? drift : chipP), "짧은 이름", fd > 0)),
    },
  };
}

/** 장면 2: GitLab Flow. main 의 변경이 환경 브랜치로 내려간다. */
const ENV = ["main", "test", "acceptance", "production"];
const EY = [55, 105, 155, 205];
const ex = (k: number, hop: number): number => 190 + 40 * k + 70 * hop;
const envPos = (k: number, hop: number): P => [ex(k, hop), EY[hop]];

function gitlab(t: number): Record<string, Parts> {
  let lines = "";
  let nodes = node(...envPos(0, 0)) + node(...envPos(1, 0));
  let chips = "";
  for (const k of [0, 1]) {
    for (let hop = 1; hop <= 3; hop++) {
      const start = 4 * k + 5 * (hop - 1);
      const f = ph(t, start, 5);
      const a = envPos(k, hop - 1);
      const b = envPos(k, hop);
      if (f > 0) lines += poly(upto([a, b], f), "wire dash");
      if (f >= 0.6) nodes += node(...b, "m", ph(f, 0.6, 0.4));
      if (f > 0 && f < 1) chips += token(...mix(a, b, f));
    }
  }
  const lanes = EY.map(y => laneLine(y, X0, X1, "wire ink")).join("");
  return {
    lane: { lines: lanes + lines, nodes, chips },
  };
}

/** 장면 3: trunk-based. 짧은 브랜치가 24시간 구간마다 trunk 로 합쳐진다. */
const TY = 95;
const BY = 170;
const TICKS = [150, 300, 450, 600];
const STEP = 110;

function trunk(t: number): Record<string, Parts> {
  let lines = "";
  let nodes = "";
  let chips = "";
  const heads: P[] = [];
  for (let k = 0; k < 3; k++) {
    const T: P = [TICKS[0] + STEP * k, TY];
    const b: P = [T[0] + 45, BY];
    const M: P = [T[0] + STEP, TY];
    const f = ph(t, 8 * k, 8);
    if (f > 0) {
      lines +=
        poly(upto([T, b], clamp(f / 0.5)), "wire blue") +
        poly(upto([b, M], clamp((f - 0.5) / 0.5)), "wire dash") +
        poly(upto([T, M], clamp((f - 0.5) / 0.5)), "wire ink");
      if (f >= 0.45) nodes += node(...b, "c", ph(f, 0.45, 0.1));
      if (f >= 0.9) nodes += node(...M, k === 2 ? "off" : "m", ph(f, 0.9, 0.1));
      if (f < 1) chips += token(...tip([T, b, M], f));
    }
    heads.push(M);
  }
  const flag = ph(t, 24, 4);
  if (flag > 0)
    chips += refChip(heads[2][0], TY - 26 - 10 * (1 - flag), "flag 로 숨김");
  const axis =
    line(TICKS[0], 235, TICKS[TICKS.length - 1], 235, "wire faint") +
    TICKS.map(x => line(x, 229, x, 241, "wire ink")).join("") +
    text((TICKS[0] + TICKS[1]) / 2, 256, "24시간", "sm mut");
  return {
    lane: { lines: axis + lines, nodes: node(TICKS[0], TY) + nodes, chips },
  };
}

/** 장면 4: trunk-based 의 release. 왼쪽은 release 브랜치를 따서 지우고, 오른쪽은 바로 릴리스하고 앞으로 고친다. */
const PX = [10, 345];
const frame = (px: number, title: string): string =>
  rect(px, 30, 325, 212, "panel", 8) + text(px + 162, 52, title, "h");
const tr = (px: number, k: number): P => [px + 60 + 50 * k, 115];

function release(t: number): Record<string, Parts> {
  const [l, r] = PX;
  const rel1: P = [l + 215, 185];
  const rel2: P = [l + 265, 185];
  const fa = ph(t, 0, 6);
  const fb = ph(t, 6, 4);
  const fd = ph(t, 10, 6);
  const relTip: P = fb > 0 ? mix(rel1, rel2, fb) : mix(tr(l, 2), rel1, fa);
  const chipP = below(relTip);
  const drift: P = [chipP[0] + 10 * fd * 3, chipP[1] + 3 * fd];
  const tagP = ph(t, 0, 5);
  const bug = t >= 5;
  const fix = ph(t, 8, 8);
  const t3 = tr(r, 3);
  const trunkL = [0, 1, 2].map(k => tr(l, k));
  const trunkR = [0, 1, 2].map(k => tr(r, k));
  return {
    left: {
      lines:
        poly(trunkL) +
        poly(upto([tr(l, 2), rel1], fa), "wire blue") +
        poly(upto([rel1, rel2], fb), "wire blue"),
      nodes:
        trunkL.map(p => node(...p)).join("") +
        (fa >= 0.7 ? node(...rel1, "c", ph(fa, 0.7, 0.3)) : "") +
        (fb >= 0.7 ? node(...rel2, "c", ph(fb, 0.7, 0.3)) : ""),
      chips:
        fd >= 1 ? "" : refChip(...(fd > 0 ? drift : chipP), "release", fd > 0),
    },
    right: {
      lines: poly(trunkR) + poly(upto([tr(r, 2), t3], fix), "wire ink"),
      nodes:
        trunkR
          .map((p, k) => node(...p, k === 2 && bug ? "bug" : "c"))
          .join("") + (fix >= 0.7 ? node(...t3, "c", ph(fix, 0.7, 0.3)) : ""),
      chips:
        tagChip(trunkR[2][0], trunkR[2][1], "릴리스", tagP) +
        (fix > 0 && fix < 1 ? token(...tip([tr(r, 2), t3], fix)) : "") +
        (fix >= 1 ? text(t3[0], t3[1] + 28, "fix forward", "sm b") : ""),
    },
  };
}

export const viz: NetViz = {
  title: "GitHub Flow, GitLab Flow, trunk-based 의 흐름",
  label:
    "GitHub Flow 는 짧은 브랜치가 PR 리뷰를 거쳐 main 에 합쳐지고, GitLab Flow 는 main 의 변경이 환경 브랜치로 내려가며, trunk-based 는 짧은 브랜치가 trunk 에 계속 합쳐지는 과정",
  W: 680,
  H: 300,
  scenes() {
    const out = [];
    const T1 = PS[PS.length - 1];
    const mk = (n: number, f: (t: number) => Record<string, Parts>, b: Board) =>
      Array.from({ length: n }, (_, i) => {
        const o = f(i + 1);
        return b.render(o);
      });
    {
      const b = new Board(
        legendRow([
          ["c", "커밋"],
          ["m", "merge 커밋"],
          ["t", "이동하는 변경"],
          ["chip", "브랜치 이름표"],
        ])
      );
      b.set("lab", { chips: laneLabel(GH.YM, "main") });
      out.push(
        sceneOf(
          "짧은 이름 브랜치에 커밋을 쌓아 원격에 push 하고, PR 리뷰를 거쳐 main 에 합쳐진 뒤 이름표가 지워집니다.",
          mk(T1, github, b)
        )
      );
    }
    {
      const b = new Board(
        legendRow([
          ["c", "커밋"],
          ["m", "환경 브랜치로 합쳐진 커밋"],
          ["t", "내려가는 변경"],
        ])
      );
      b.set("lab", { chips: ENV.map((n, k) => laneLabel(EY[k], n)).join("") });
      out.push(
        sceneOf(
          "예로 드는 구성에서 main 의 변경이 test, acceptance, production 으로 차례로 합쳐지며 내려갑니다.",
          mk(22, gitlab, b)
        )
      );
    }
    {
      const b = new Board(
        legendRow([
          ["c", "커밋"],
          ["m", "merge 커밋"],
          ["t", "이동하는 변경"],
        ])
      );
      b.set("lab", { chips: laneLabel(TY, "trunk") });
      out.push(
        sceneOf(
          "한 명이 짧게 끝내는 브랜치가 구간마다 trunk 로 합쳐지고, 끝나지 않은 기능은 flag 로 숨깁니다.",
          mk(28, trunk, b)
        )
      );
    }
    {
      const b = new Board(
        frame(PX[0], "release 브랜치를 따는 경우") +
          frame(PX[1], "trunk 에서 바로 릴리스") +
          legendRow([
            ["c", "커밋"],
            ["bug", "버그 있는 커밋"],
            ["chip", "브랜치 이름표"],
          ])
      );
      out.push(
        sceneOf(
          "왼쪽은 trunk 에서 release 브랜치를 따 커밋을 쌓고 지우며, 오른쪽은 trunk 에서 바로 릴리스하고 버그를 새 커밋으로 고칩니다.",
          mk(18, release, b)
        )
      );
    }
    out.forEach(s => (s.stepMs = 60));
    return out;
  },
};
