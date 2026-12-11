import { quickFrames } from "../sort/quickFrames.ts";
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

export const frames = () => quickFrames(INPUT6);
const LG: [Role, string][] = [
  ["cmp", "비교"],
  ["pivot", "피벗"],
  ["move", "교환"],
  ["sorted", "확정"],
  ["dim", "범위 밖"],
];
const RANGES: [number, number, string][] = [
  [0, 8, "피벗 3 보다 작은 2 와 1 이 앞으로 모이고 피벗이 제자리에 놓입니다"],
  [9, 12, "왼쪽 구간은 1 과 2 가 차례로 확정됩니다"],
  [13, 16, "오른쪽 구간은 피벗 4 가 제자리에 놓입니다"],
  [17, 21, "남은 6 과 5 도 확정되어 끝납니다"],
];

export const viz: NetViz = {
  title: "퀵 정렬: 피벗을 기준으로 가르기",
  label: "숫자 6개 [6, 2, 4, 1, 5, 3] 을 퀵 정렬하는 과정",
  W: 680,
  H: 380,
  scenes() {
    const fs = frames();
    const h = (f: SF) => `비교 ${f.compares} · 교환 ${f.swaps}`;
    return fit(
      RANGES.map(([a, b, c]) =>
        scene(
          play(fs, a, b, h, { pivot: "피벗" }, GEO_FAR).map(p =>
            drawPic(p, LG, GEO_FAR)
          ),
          c
        )
      )
    );
  },
};
