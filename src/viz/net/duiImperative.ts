import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { dot, hold, nb, route, scene, sync, type P } from "./duiKit.ts";

const PW = 325;
const PY = 24;
const PH = 232;
const PX = [10, 345];
const VX = [54, 162, 270];

type S = {
  count: number;
  cCls: string;
  views: number[];
  vCls: string[];
  fCls: string;
  dots: P[];
  note: string;
};

const base: S = {
  count: 0,
  cCls: "box",
  views: [0, 0, 0],
  vCls: ["box", "box", "box"],
  fCls: "box",
  dots: [],
  note: "",
};

function panel(px: number, decl: boolean, s: S): string {
  let g =
    rect(px, PY, PW, PH, "panel", 8) +
    text(px + PW / 2, PY + 20, decl ? "선언형" : "명령형", "h");
  g +=
    nb(px + 12, 58, 44, 28, "누름") +
    nb(px + 100, 58, 110, 28, "count " + s.count, s.cCls);
  g += nb(px + 100, 112, 110, 28, decl ? "f(count)" : "핸들러", s.fCls);
  VX.forEach((vx, i) => {
    g += nb(
      px + vx - 42,
      190,
      84,
      30,
      "화면 " + "ABC"[i] + " " + s.views[i],
      s.vCls[i]
    );
  });
  g += arrow(px + 57, 72, px + 99, 72);
  g += arrow(px + 155, 87, px + 155, 111);
  VX.forEach((vx, i) => {
    g +=
      decl || i < 2
        ? arrow(px + 155, 141, px + vx, 189)
        : line(px + 155, 141, px + vx, 189, "wire faint dash");
  });
  if (s.note) g += text(px + PW / 2, 244, s.note, "sm hot b");
  s.dots.forEach(p => (g += dot(p)));
  return g;
}

const draw = (l: S, r: S) => panel(PX[0], false, l) + panel(PX[1], true, r);

export const viz: NetViz = {
  title: "버튼을 눌렀을 때 화면 세 곳이 갱신되는 두 방식",
  label:
    "count 가 바뀔 때 명령형은 핸들러가 화면 A, B 를 차례로 고치고 C 를 빠뜨리며, 선언형은 f(count) 가 세 화면을 함께 맞추는 과정",
  W: 680,
  H: 268,
  scenes(): Scene[] {
    const one: S = { ...base, count: 1, cCls: "cmp" };
    const press = (px: number): S[] => [
      ...route(
        [
          [px + 34, 72],
          [px + 85, 72],
        ],
        7
      ).map(p => ({ ...base, dots: [p] })),
      ...hold(one, 4),
    ];
    const [a1, b1] = sync(press(PX[0]), press(PX[1]));

    const lx = PX[0];
    const fa = route(
      [
        [lx + 155, 147],
        [lx + 54, 176],
      ],
      8
    );
    const fb = route(
      [
        [lx + 155, 147],
        [lx + 162, 176],
      ],
      8
    );
    const toH = route(
      [
        [lx + 155, 90],
        [lx + 155, 106],
      ],
      6
    );
    const hOn: S = { ...one, fCls: "cmp" };
    const lA: S = { ...hOn, views: [1, 0, 0], vCls: ["cmp", "box", "box"] };
    const lDone: S = { ...hOn, views: [1, 1, 0], vCls: ["cmp", "cmp", "box"] };
    const a2: S[] = [
      ...toH.map(p => ({ ...one, dots: [p] })),
      ...hold(hOn, 2),
      ...fa.map(p => ({ ...hOn, dots: [p] })),
      ...hold(lA, 2),
      ...fb.map(p => ({ ...lA, dots: [p] })),
      ...hold(lDone, 5),
    ];

    const rx = PX[1];
    const toF = route(
      [
        [rx + 155, 90],
        [rx + 155, 106],
      ],
      6
    );
    const g0 = route(
      [
        [rx + 155, 147],
        [rx + 54, 176],
      ],
      8
    );
    const g1 = route(
      [
        [rx + 155, 147],
        [rx + 162, 176],
      ],
      8
    );
    const g2 = route(
      [
        [rx + 155, 147],
        [rx + 270, 176],
      ],
      8
    );
    const rDone: S = {
      ...one,
      fCls: "cmp",
      views: [1, 1, 1],
      vCls: ["cmp", "cmp", "cmp"],
    };
    const b3: S[] = [
      ...toF.map(p => ({ ...one, dots: [p] })),
      ...hold({ ...one, fCls: "cmp" }, 2),
      ...g0.map((p, k) => ({ ...one, fCls: "cmp", dots: [p, g1[k], g2[k]] })),
      ...hold(rDone, 5),
    ];

    const flash: S[] = Array.from({ length: 13 }, (_, k) => ({
      ...lDone,
      vCls: ["cmp", "cmp", k % 2 ? "box" : "act"],
      note: "화면 C 는 0 으로 남음",
    }));
    const rNote: S = { ...rDone, note: "화면 A, B, C 모두 1" };

    const [a2s, b2s] = sync(a2, [one]);
    const [a3s, b3s] = sync([lDone], b3);
    const [a4s, b4s] = sync(flash, [rNote]);
    return [
      scene(
        a1.map((s, k) => draw(s, b1[k])),
        "버튼을 누르면 두 방식 모두 count 가 0 에서 1 이 됩니다."
      ),
      scene(
        a2s.map((s, k) => draw(s, b2s[k])),
        "명령형은 핸들러가 화면 A 를 고친 뒤 B 를 고치고, C 는 빠뜨립니다."
      ),
      scene(
        a3s.map((s, k) => draw(s, b3s[k])),
        "선언형은 count 로 f 를 다시 계산하고 그 결과가 화면 A, B, C 에 한꺼번에 반영됩니다."
      ),
      scene(
        a4s.map((s, k) => draw(s, b4s[k])),
        "수정 코드를 하나 빠뜨리면 명령형에서는 그 화면이 이전 값으로 남습니다."
      ),
    ];
  },
};
