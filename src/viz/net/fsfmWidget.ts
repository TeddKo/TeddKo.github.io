import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { at, node, scene, wireArrow, type Pt } from "./fsfmKit.ts";

const KEYS = ["name", "description", "stargazersCount", "forksCount"];
const SLOT_Y = (i: number) => 76 + i * 20;

type St = {
  slots?: number;
  wid?: number;
  label?: string;
  dots?: Pt[];
  router?: boolean;
  prov?: boolean;
  gate?: boolean;
  newest?: boolean;
};

function draw(s: St): string {
  let g =
    line(340, 34, 340, 292, "wire dash faint") +
    text(170, 26, "Flutter (Dart)", "h") +
    text(510, 26, "Android (Kotlin)", "h");
  g += rect(10, 40, 140, 130, "panel", 8) + text(80, 56, "즐겨찾기", "b sm");
  for (let i = 0; i < 3; i++)
    g +=
      rect(20, 66 + i * 30, 120, 22, i === 0 && s.newest ? "cmp" : "box", 4) +
      text(28, 81 + i * 30, "Repository " + (i + 1), "sm", "start");
  if (s.newest) g += text(132, 63, "최신", "sm hot b", "end");
  g += node(185, 70, 130, 34, "FavoritesViewModel");
  g += node(185, 150, 130, 34, "ProviderContainer", s.prov ? "cmp" : "box");
  g += node(185, 230, 130, 34, "go_router", s.router ? "cmp" : "box");
  if (s.router) g += text(250, 280, "/favorites", "sm hot b");
  g +=
    rect(380, 50, 130, 110, "panel", 8) +
    text(445, 66, "SharedPreferences", "b sm");
  g +=
    rect(535, 50, 135, 110, "panel", 8) +
    text(602, 66, "LatestFavoriteWidget", "b sm");
  const fill = (n: number | undefined, i: number) =>
    Math.max(0, Math.min(1, (n ?? 0) * 4 - i));
  KEYS.forEach((k, i) => {
    const a = fill(s.slots, i);
    const b = fill(s.wid, i);
    g +=
      rect(390, SLOT_Y(i), 110, 16, a >= 1 ? "bluebox" : "panel", 4) +
      text(445, SLOT_Y(i) + 12, k, a >= 1 ? "sm inv" : "sm mut");
    g +=
      rect(545, SLOT_Y(i), 115, 16, b >= 1 ? "act" : "panel", 4) +
      text(602, SLOT_Y(i) + 12, k, b >= 1 ? "sm inv" : "sm mut");
  });
  g +=
    wireArrow(
      [
        [315, 87],
        [380, 87],
      ],
      "wire"
    ) +
    wireArrow(
      [
        [510, 105],
        [535, 105],
      ],
      "wire"
    );
  if (s.gate)
    g +=
      rect(331, 158, 18, 40, "cmp", 4) +
      text(340, 214, "MethodChannel", "sm hot b");
  if (s.label) g += s.label;
  for (const [x, y] of s.dots ?? []) g += circle(x, y, 5, "act");
  return g;
}

const lab = (t: string) => text(250, 62, t, "sm hot b");
const slotPath = (i: number): Pt[] => [
  [315, 87],
  [345, 87],
  [345, SLOT_Y(i) + 8],
  [388, SLOT_Y(i) + 8],
];
const widPath = (i: number): Pt[] => [
  [502, SLOT_Y(i) + 8],
  [523, SLOT_Y(i) + 8],
  [523, SLOT_Y(i) + 8],
  [543, SLOT_Y(i) + 8],
];
const CALL: Pt[] = [
  [440, 167],
  [317, 167],
];
const BACK: Pt[] = [...CALL].reverse();
const TAPP: Pt[] = [
  [602, 160],
  [602, 247],
  [317, 247],
];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export const viz: NetViz = {
  title: "즐겨찾기 한 건이 홈 위젯에 닿는 길",
  label:
    "가장 최근 즐겨찾기 한 건이 SharedPreferences 를 거쳐 홈 위젯에 그려지고 위젯 탭이 /favorites 로 앱을 여는 흐름",
  W: 680,
  H: 302,
  scenes(): Scene[] {
    const s1 = tween(5, t =>
      draw({
        newest: true,
        label: text(250, 62, "_updateWidget", "sm hot b"),
        dots: [
          at(
            [
              [150, 77],
              [185, 87],
            ],
            t * 0.9
          ),
        ],
      })
    );
    const s2 = tween(7, t =>
      draw({
        newest: true,
        label: lab("saveWidgetData"),
        slots: t,
        dots: KEYS.map((_, i) => clamp(t * 1.6 - i * 0.2))
          .map((u, i) => (u > 0 && u < 1 ? at(slotPath(i), u * 0.95) : null))
          .filter((p): p is Pt => p !== null),
      })
    );
    const s3 = tween(6, t =>
      draw({
        newest: true,
        slots: 1,
        wid: t,
        label: lab("updateWidget"),
        dots: KEYS.map((_, i) => clamp(t * 1.6 - i * 0.2))
          .map((u, i) => (u > 0 && u < 1 ? at(widPath(i), u * 0.95) : null))
          .filter((p): p is Pt => p !== null),
      })
    );
    const base: St = { newest: true, slots: 1, wid: 1 };
    const s4 = [
      ...tween(7, t =>
        draw({
          ...base,
          label: text(
            460,
            232,
            "searchfavorites://app/favorites",
            "sm hot b mono"
          ),
          dots: [at(TAPP, t * 0.92)],
        })
      ),
      draw({
        ...base,
        router: true,
        label: text(
          460,
          232,
          "searchfavorites://app/favorites",
          "sm hot b mono"
        ),
      }),
    ];
    const s5 = [
      ...tween(5, t =>
        draw({ ...base, gate: true, dots: [at(CALL, t * 0.92)] })
      ),
      draw({ ...base, gate: true, prov: true }),
      ...tween(5, t =>
        draw({
          ...base,
          gate: true,
          prov: true,
          dots: [at(BACK, t * 0.9), at(BACK, clamp(t * 0.9 - 0.1))],
        })
      ),
    ];
    return [
      scene(
        "즐겨찾기를 불러오거나 삭제하면 _updateWidget 이 가장 최근 항목 한 건을 읽습니다.",
        s1,
        100
      ),
      scene(
        "saveWidgetData 가 그 항목의 값 네 개를 SharedPreferences 에 저장합니다.",
        s2,
        100
      ),
      scene(
        "updateWidget 이 위젯을 갱신하면 위젯이 SharedPreferences 의 값을 읽어 그립니다.",
        s3,
        100
      ),
      scene(
        "위젯을 탭하면 searchfavorites://app/favorites 로 앱이 열리고 go_router 가 /favorites 로 이동합니다.",
        s4,
        100
      ),
      scene(
        "getLatestFavorite 호출이 오면 ProviderContainer 에서 UseCase provider 를 읽어 이름과 설명을 돌려줍니다.",
        s5,
        100
      ),
    ];
  },
};
