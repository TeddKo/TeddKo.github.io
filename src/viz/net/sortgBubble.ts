import { bubbleFrames } from "../sort/bubbleFrames.ts";
import type { NetViz } from "./svg.ts";
import {
  INPUT6,
  drawPic,
  fit,
  fromBubble,
  play,
  scene,
  type Role,
} from "./sortgKit.ts";

export const frames = () => bubbleFrames(INPUT6).map(fromBubble);
const LG: [Role, string][] = [
  ["cmp", "비교"],
  ["move", "교환"],
  ["sorted", "확정"],
];
const RANGES: [number, number, string][] = [
  [0, 10, "6 이 이웃과 차례로 자리를 바꾸며 오른쪽 끝까지 밀려 갑니다"],
  [11, 17, "둘째 바퀴는 남은 구간만 비교하고 5 가 끝에 놓입니다"],
  [18, 23, "셋째 바퀴에서 4 가 자리를 찾습니다"],
  [24, 27, "교환 없이 끝난 바퀴를 확인하고 멈춥니다"],
];

export const viz: NetViz = {
  title: "버블 정렬: 이웃끼리 비교해 큰 값을 오른쪽으로",
  label: "숫자 6개 [6, 2, 4, 1, 5, 3] 을 버블 정렬하는 과정",
  W: 680,
  H: 276,
  scenes() {
    const fs = frames();
    const h = (f: (typeof fs)[number]) =>
      `비교 ${f.compares} · 교환 ${f.swaps}`;
    return fit(
      RANGES.map(([a, b, c]) =>
        scene(
          play(fs, a, b, h).map(p => drawPic(p, LG)),
          c
        )
      )
    );
  },
};
