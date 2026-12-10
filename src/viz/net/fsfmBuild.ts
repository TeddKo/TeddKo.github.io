import { rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { scene, wire } from "./fsfmKit.ts";
import { EDGES } from "./fsfmPackages.ts";

/** 의존되는 패키지부터 먼저 생성 코드를 만든다. 열 하나가 한 단계. */
export const LEVELS: string[][] = [
  ["shared_common", "shared_util", "core_designsystem"],
  ["core_domain", "core_network", "core_database", "shared_ui"],
  ["core_data"],
  ["feature_search", "feature_favorites", "feature_root", "router"],
];

const CX = [85, 255, 425, 595];
const BW = 150;
const BH = 28;
const ry = (i: number) => 62 + i * 38;

type St = {
  vis: boolean[];
  boot: number[];
  gen: number[];
  chip: { x: number; label: string; w: number } | null;
  hdr: boolean;
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));

const lv = (n: string) => LEVELS.findIndex(l => l.includes(n));
const cy = (n: string) => ry(LEVELS[lv(n)].indexOf(n)) + 14;

function draw(s: St): string {
  let g = "";
  const building = s.chip?.label === "melos run build";
  for (const e of EDGES) {
    const a = lv(e.from);
    const b = lv(e.to);
    if (a - b !== 1 || !s.vis[a]) continue;
    g += wire(
      [
        [CX[b] + BW / 2, cy(e.to)],
        [CX[a] - BW / 2, cy(e.from)],
      ],
      s.gen[b] >= 1 ? "wire hot" : "wire faint"
    );
  }
  LEVELS.forEach((names, l) => {
    if (s.hdr) g += text(CX[l], 52, String(l + 1), "b sm mut");
    if (!s.vis[l]) return;
    names.forEach((n, i) => {
      const x = CX[l] - BW / 2;
      const y = ry(i);
      const locked = building && l > 0 && s.gen[l - 1] < 1 && s.gen[l] <= 0;
      const cls =
        s.gen[l] >= 1
          ? "cmp"
          : locked
            ? "soft"
            : s.boot[l] >= 1
              ? "box"
              : "off";
      g += rect(x, y, BW, BH, cls, 6) + text(CX[l], y + 13, n, "b sm");
      g += rect(x + 8, y + 19, BW - 16, 4, "panel", 2);
      if (s.boot[l] > 0 && s.gen[l] <= 0)
        g += rect(x + 8, y + 19, (BW - 16) * s.boot[l], 4, "bluebox", 2);
      if (s.gen[l] > 0)
        g += rect(x + 8, y + 19, (BW - 16) * s.gen[l], 4, "act", 2);
    });
  });
  if (s.chip) {
    const { x, label, w } = s.chip;
    g += rect(x - w / 2, 8, w, 22, "act", 11) + text(x, 23, label, "b sm inv");
  }
  const ly = 238;
  return (
    g +
    rect(30, ly - 11, 26, 14, "off", 3) +
    text(62, ly, "생성 코드 없음", "sm mut", "start") +
    rect(210, ly - 11, 26, 14, "bluebox", 3) +
    text(242, ly, "의존성 받음", "sm mut", "start") +
    rect(380, ly - 11, 26, 14, "cmp", 3) +
    text(412, ly, "생성 완료", "sm mut", "start") +
    rect(530, ly - 11, 26, 14, "soft", 3) +
    text(562, ly, "의존 대기", "sm mut", "start")
  );
}

const st = (p: Partial<St> = {}): St => ({
  vis: [true, true, true, true],
  boot: [1, 1, 1, 1],
  gen: [0, 0, 0, 0],
  chip: null,
  hdr: true,
  ...p,
});

const sweep = (
  n: number,
  label: string,
  w: number,
  f: (x: number) => Partial<St>
) =>
  tween(n, t => {
    const x = CX[0] + (CX[3] - CX[0]) * t;
    return draw(st({ chip: { x, label, w }, ...f(x) }));
  });

export const viz: NetViz = {
  title: "클론한 저장소에서 생성 코드가 만들어지는 순서",
  label:
    "git clone 직후 비어 있는 패키지가 melos bootstrap 과 melos run build 로 의존되는 패키지부터 생성 코드를 갖추는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const none = [0, 0, 0, 0];
    const s1 = sweep(6, "git clone", 70, x => ({
      vis: CX.map(c => x >= c - 30),
      boot: none,
      hdr: false,
    }));
    const s2 = sweep(6, "melos bootstrap", 112, x => ({
      boot: CX.map(c => clamp((x - (c - 60)) / 90)),
      hdr: false,
    }));
    const chip = (l: number) => ({
      x: CX[l],
      label: "melos run build",
      w: 112,
    });
    const fill = (l: number, n: number) =>
      tween(n, t =>
        draw(
          st({
            chip: chip(l),
            gen: CX.map((_, i) => (i < l ? 1 : i === l ? t : 0)),
          })
        )
      );
    const move = (l: number, n: number) =>
      tween(n, t =>
        draw(
          st({
            chip: {
              x: CX[l - 1] + (CX[l] - CX[l - 1]) * t,
              label: "melos run build",
              w: 112,
            },
            gen: CX.map((_, i) => (i < l ? 1 : 0)),
          })
        )
      );
    return [
      scene("클론 직후에는 패키지마다 생성 코드가 없습니다.", s1),
      scene("melos bootstrap 이 의존성을 받습니다.", s2),
      scene("먼저 앱 내부 패키지에 의존하지 않는 셋이 채워집니다.", fill(0, 8)),
      scene(
        "의존이 끝난 core_domain, core_network, core_database, shared_ui 가 이어집니다.",
        [...move(1, 3), ...fill(1, 6)]
      ),
      scene(
        "core_data 는 의존 셋이 끝난 뒤에, 마지막으로 feature 셋과 router 가 끝납니다.",
        [...move(2, 3), ...fill(2, 5), ...move(3, 3), ...fill(3, 5)]
      ),
    ];
  },
};
