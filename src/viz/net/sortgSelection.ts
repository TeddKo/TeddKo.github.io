import { selectionFrames } from "../sort/selectionFrames.ts";
import type { NetViz } from "./svg.ts";
import {
  GEO_FAR,
  INPUT6,
  drawPic,
  fit,
  play,
  scene,
  type Role,
  type SF,
} from "./sortgKit.ts";

export const frames = () => selectionFrames(INPUT6);
const LG: [Role, string][] = [
  ["cmp", "비교"],
  ["pivot", "최솟값 후보"],
  ["move", "교환"],
  ["sorted", "확정"],
];
const RANGES: [number, number, string][] = [
  [0, 6, "구간을 끝까지 훑어 찾은 1 이 맨 앞 칸과 자리를 바꿉니다"],
  [7, 11, "둘째 회전은 2 가 이미 최솟값이라 교환 없이 확정됩니다"],
  [12, 16, "셋째 회전에서 3 이 세 번째 칸으로 갑니다"],
  [17, 20, "넷째 회전에서 4 가 네 번째 칸으로 갑니다"],
  [21, 23, "남은 5 는 이미 제자리여서 끝납니다"],
];

export const viz: NetViz = {
  title: "선택 정렬: 남은 구간의 최솟값을 앞으로",
  label: "숫자 6개 [6, 2, 4, 1, 5, 3] 을 선택 정렬하는 과정",
  W: 680,
  H: 380,
  scenes() {
    const fs = frames();
    const h = (f: SF) => `비교 ${f.compares} · 교환 ${f.swaps}`;
    return fit(
      RANGES.map(([a, b, c]) =>
        scene(
          play(fs, a, b, h, { pivot: "최솟값" }, GEO_FAR).map(p =>
            drawPic(p, LG, GEO_FAR)
          ),
          c
        )
      )
    );
  },
};
