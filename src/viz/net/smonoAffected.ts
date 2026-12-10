import { arrow, tween, text, type NetViz, type Scene } from "./svg.ts";
import { along, box, chip, clamp01, type Pt } from "./smonoKit.ts";

export const DEPS: Record<string, string[]> = {
  "order-api": ["domain-core", "common-web"],
  "batch-worker": ["domain-core"],
  "admin-api": [],
  "domain-core": [],
  "common-web": [],
};

/** changed 를 의존하는 프로젝트를 모두 모은다. */
export const rebuilt = (changed: string): string[] => {
  const out = new Set([changed]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [p, ds] of Object.entries(DEPS)) {
      if (!out.has(p) && ds.some(x => out.has(x))) (out.add(p), (grew = true));
    }
  }
  return [...out];
};

const POS: Record<string, [number, number]> = {
  "batch-worker": [30, 40],
  "order-api": [260, 40],
  "admin-api": [540, 40],
  "domain-core": [30, 150],
  "common-web": [230, 150],
  "test-support": [430, 150],
};
const W = 120;
const H = 44;
const N = 9;
const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 120,
  caption,
});
const ctr = (p: string): Pt => [POS[p][0] + W / 2, POS[p][1] + H / 2];
const link = (p: string, x: string, cls: string) =>
  arrow(
    POS[p][0] + W / 2,
    POS[p][1] + H + 2,
    POS[x][0] + W / 2,
    POS[x][1] - 2,
    cls
  );

function graph(hot: string[], sub: Record<string, string>): string {
  let g = text(660, 242, "화살표 = 의존", "sm mut", "end");
  for (const [p, ds] of Object.entries(DEPS))
    for (const x of ds) g += link(p, x, "wire");
  g += link("order-api", "test-support", "wire dash");
  for (const [p, [x, y]] of Object.entries(POS))
    g += box(x, y, W, H, p, hot.includes(p) ? "cmp" : "box", sub[p] ?? "");
  return g;
}

const hit = rebuilt("domain-core");
const done = {
  "domain-core": "컴파일",
  "order-api": "컴파일",
  "batch-worker": "컴파일",
};
const upto = {
  "common-web": "UP-TO-DATE",
  "admin-api": "UP-TO-DATE",
  "test-support": "UP-TO-DATE",
};

const change = tween(N, t => {
  const [x, y] = along(
    [
      [330, 226],
      [100, 214],
    ] as Pt[],
    t
  );
  return (
    graph(t >= 1 ? ["domain-core"] : [], {}) +
    chip(x, y, "Order 필드 추가", "act")
  );
});

const spread = tween(N, t => {
  const chips = ["order-api", "batch-worker"]
    .map(p => {
      const [x, y] = along([ctr("domain-core"), ctr(p)] as Pt[], t);
      return t < 1 ? chip(x, y, "변경", "act") : "";
    })
    .join("");
  return (
    chips +
    graph(t >= 1 ? hit : ["domain-core"], t >= 1 ? { ...done, ...upto } : {})
  );
});

const ci = tween(N, t => {
  const up = along(
    [
      [520, 106],
      [400, 148],
    ] as Pt[],
    clamp01(t / 0.5)
  );
  const down = along(
    [
      [270, 148],
      [150, 108],
    ] as Pt[],
    clamp01((t - 0.5) / 0.5)
  );
  return (
    box(20, 50, 190, 54, "개발자 PC", "box", "읽기만") +
    box(470, 50, 190, 54, "CI 서버", "cmp", "isPush = isCiServer") +
    box(245, 150, 190, 44, "원격 빌드 캐시", t >= 0.5 ? "cmp" : "box") +
    arrow(520, 106, 400, 148, "wire hot") +
    arrow(270, 148, 150, 108, "wire blue") +
    (t <= 0.5
      ? chip(up[0], up[1], "출력", "act")
      : chip(down[0], down[1], "출력", "bluebox"))
  );
});

const FILES = ["domain-core", "admin-api"];
const paths = tween(N, t => {
  const f1 = along(
    [
      [70, 70],
      [480, 70],
    ] as Pt[],
    t
  );
  const f2 = along(
    [
      [70, 140],
      [250, 140],
    ] as Pt[],
    t
  );
  return (
    box(300, 40, 80, 120, "paths 필터", t >= 0.55 ? "cmp" : "box") +
    box(520, 40, 140, 60, "order-api CI", t >= 1 ? "cmp" : "off") +
    chip(f1[0], f1[1], FILES[0], "bluebox") +
    chip(f2[0], f2[1], FILES[1], "act")
  );
});

const block = tween(10, t => {
  const push = along(
    [
      [140, 90],
      [268, 55],
    ] as Pt[],
    clamp01(t / 0.35)
  );
  const skipped = t >= 0.35;
  const k = clamp01((t - 0.6) / 0.4);
  const merge = along(
    [
      [190, 100],
      [262, 100],
    ] as Pt[],
    k < 0.5 ? k * 2 : 2 - k * 2
  );
  const pend = skipped && Math.floor(t * 8) % 2 === 0;
  return (
    box(20, 70, 120, 60, "PR", "box") +
    box(
      290,
      30,
      150,
      50,
      "워크플로",
      skipped ? "off" : "box",
      skipped ? "건너뜀" : ""
    ) +
    box(
      290,
      120,
      150,
      60,
      "필수 체크",
      skipped && pend ? "off" : "box",
      skipped ? "대기" : ""
    ) +
    box(520, 70, 140, 60, "병합", "off", t >= 0.8 ? "막힘" : "") +
    (t <= 0.35 ? chip(push[0], push[1], "푸시", "bluebox") : "") +
    (t > 0.6 ? chip(merge[0], merge[1], "병합 시도", "act") : "")
  );
});

export const viz: NetViz = {
  title: "domain-core 변경의 영향 범위와 CI 의 캐시·경로 필터",
  label:
    "domain-core 변경이 order-api 와 batch-worker 로 번지고, CI 서버만 원격 캐시에 쓰며, paths 필터가 워크플로를 거르고 필수 체크가 대기로 남는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      sc(
        change,
        "domain-core 의 Order 클래스에 필드를 추가한 뒤 ./gradlew compileKotlin 을 실행합니다."
      ),
      sc(
        spread,
        "domain-core 와 이를 의존하는 order-api, batch-worker 만 컴파일되고 나머지는 UP-TO-DATE 입니다."
      ),
      sc(
        ci,
        "isPush = isCiServer 로 CI 서버만 원격 캐시에 출력을 쓰고 개발자 PC 는 읽기만 합니다."
      ),
      sc(
        paths,
        "변경된 파일이 패턴에 하나도 맞지 않으면 워크플로가 실행되지 않습니다."
      ),
      sc(block, "필수 체크가 대기로 남은 PR 은 병합이 막힙니다."),
    ];
  },
};
