import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { P, chip, head, sc } from "./jenkinsKit.ts";

/** 빌드 한 번이 만드는 pod 안의 컨테이너. jnlp 는 Jenkins agent 가 도는 기본 컨테이너 이름이다. */
export const POD = ["jnlp", "builder"] as const;
export const FIXED_AGENTS = 3;

const CTL =
  rect(20, 90, 90, 50, "box", 6) + text(65, 119, "controller", "sm b");

function pod(
  x: number,
  y: number,
  cls: string,
  fill = [1, 1],
  cache = 0
): string {
  let g = rect(x, y, 150, 86, cls, 8) + text(x + 75, y + 16, "pod", "sm mut");
  POD.forEach((c, i) => {
    g += rect(x + 10 + i * 68, y + 26, 62, 50, fill[i] ? "box" : "off", 4);
    g += text(x + 41 + i * 68, y + 56, c, "sm mono");
  });
  for (let k = 0; k < cache; k++)
    g += rect(x + 82 + k * 17, y + 62, 14, 8, "bluebox", 2);
  return g;
}

function fixed(chipAt: [number, number] | null, busy: number): string {
  let g = head("고정 agent " + FIXED_AGENTS + "대") + CTL;
  for (let i = 0; i < FIXED_AGENTS; i++) {
    const y = 36 + i * 62;
    g +=
      rect(300, y, 300, 46, "panel", 8) +
      text(316, y + 28, "agent " + (i + 1), "sm b", "start");
    g += rect(400, y + 14, 180, 18, "off", 3);
    if (i === 0 && busy > 0) g += rect(400, y + 14, 180 * busy, 18, "act", 3);
  }
  if (chipAt) g += chip(chipAt[0], chipAt[1], "build", 44);
  return g;
}

function pull(
  layers: number,
  jnlp: boolean,
  bar: number,
  fly: [number, number] | null = null
): string {
  let g = head("이미지 pull");
  g += rect(20, 40, 130, 44, "box", 6) + text(85, 66, "이미지 저장소", "sm b");
  g += rect(330, 90, 170, 100, "panel", 8) + text(415, 108, "pod", "sm mut");
  g +=
    rect(340, 118, 70, 60, jnlp ? "bluebox" : "off", 4) +
    text(375, 152, "jnlp", jnlp ? "sm mono inv" : "sm mono mut");
  g += rect(420, 118, 70, 60, "off", 4);
  for (let k = 0; k < layers; k++) g += rect(426, 172 - k * 8, 58, 6, "act", 2);
  if (fly) g += rect(fly[0] - 29, fly[1] - 3, 58, 6, "act", 2);
  g += text(455, 131, "builder", "sm mono mut");
  g += rect(330, 205, 170, 12, "panel", 3);
  if (bar > 0) g += rect(330, 205, 170 * bar, 12, "bluebox", 3);
  return g;
}

function cache(
  podA: string,
  podB: string | null,
  vol: number,
  remote: number,
  dots: [number, number][]
): string {
  let g = head("Gradle 캐시");
  g +=
    rect(430, 40, 220, 60, vol >= 0 ? "box" : "off", 6) +
    text(540, 60, "캐시 볼륨", "sm b");
  g +=
    rect(430, 150, 220, 60, "box", 6) +
    text(540, 170, "Gradle 원격 캐시", "sm b");
  for (let k = 0; k < Math.max(0, vol); k++)
    g += rect(450 + k * 28, 72, 22, 16, "bluebox", 3);
  for (let k = 0; k < remote; k++)
    g += rect(450 + k * 28, 182, 22, 16, "bluebox", 3);
  g += podA + (podB ?? "");
  dots.forEach(([x, y]) => (g += rect(x - 6, y - 6, 12, 12, "bluebox", 6)));
  return g;
}

export const viz: NetViz = {
  title: "고정 agent 대신 빌드마다 pod 를 만들면",
  label:
    "빌드마다 pod 가 생겼다 사라지는 과정과 안드로이드의 이미지 크기와 Gradle 캐시 문제",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const a1 = P(
      [
        [110, 115],
        [300, 59],
      ],
      6
    );
    const s1 = a1.map(p => fixed(p, 0));
    [0.4, 0.8, 1, 1].forEach(b => s1.push(fixed(null, b)));
    s1.push(fixed(null, 0));
    const s2: string[] = [];
    for (let k = 0; k < 6; k++)
      s2.push(
        head("빌드 3개") +
          CTL +
          [0, 1, 2]
            .map(i => {
              const p = P(
                [
                  [110, 115],
                  [180 + i * 160, 110],
                ],
                6
              )[k];
              return chip(p[0], p[1], "build", 44);
            })
            .join("")
      );
    const podsAt = (n: number, cls: string) =>
      [0, 1, 2]
        .slice(0, n)
        .map(i => pod(130 + i * 175, 70, cls))
        .join("");
    [1, 2, 3].forEach(n => s2.push(head("pod 생성") + CTL + podsAt(n, "cmp")));
    s2.push(head("빌드 끝") + CTL + podsAt(3, "off"));
    s2.push(head("pod 삭제") + CTL);
    const lay = [0, 1, 2, 3, 4];
    const s3 = [pull(0, false, 0)];
    s3.push(pull(0, true, 0.1));
    lay.forEach(k => {
      P(
        [
          [150, 62],
          [455, 62],
          [455, 175 - k * 8],
        ],
        3
      ).forEach(([x, y], f) =>
        s3.push(pull(k, true, (k + (f + 1) / 3) / 5, [x, y]))
      );
    });
    s3.push(pull(5, true, 1));
    const podAt = (cacheN: number, cls = "box") =>
      pod(240, 70, cls, [1, 1], cacheN);
    const s4 = [0, 1, 2, 3].map(n => cache(podAt(n), null, -1, 0, []));
    s4.push(cache(podAt(3, "off"), null, -1, 0, []));
    s4.push(cache("", null, -1, 0, []));
    s4.push(cache(pod(240, 70, "cmp"), null, -1, 0, []));
    s4.push(cache(pod(240, 70, "cmp"), null, -1, 0, []));
    const outV = [0, 1, 2].map(k =>
      P(
        [
          [330 + k * 17, 130],
          [461 + k * 28, 80],
        ],
        5
      )
    );
    const outR = [0, 1, 2].map(k =>
      P(
        [
          [330 + k * 17, 130],
          [461 + k * 28, 190],
        ],
        5
      )
    );
    const s5: string[] = [];
    for (let k = 0; k < 5; k++)
      s5.push(
        cache(
          podAt(3),
          null,
          0,
          0,
          outV.map(o => o[k])
        )
      );
    for (let k = 0; k < 5; k++)
      s5.push(
        cache(
          podAt(3),
          null,
          3,
          0,
          outR.map(o => o[k])
        )
      );
    s5.push(cache(podAt(3), null, 3, 3, []));
    s5.push(cache(podAt(3, "off"), null, 3, 3, []));
    s5.push(cache("", null, 3, 3, []));
    const back = [0, 1, 2].map(k =>
      P(
        [
          [461 + k * 28, k === 1 ? 190 : 80],
          [330 + k * 17, 130],
        ],
        5
      )
    );
    for (let k = 0; k < 5; k++)
      s5.push(
        cache(
          pod(240, 70, "cmp"),
          null,
          3,
          3,
          back.map(o => o[k])
        )
      );
    s5.push(cache(pod(240, 70, "cmp", [1, 1], 3), null, 3, 3, []));
    return [
      sc("고정 agent 는 빌드가 없는 동안에도 자리를 차지합니다.", s1),
      sc("빌드가 몰리면 pod 가 늘고 끝나면 지워집니다.", s2),
      sc("SDK 이미지가 커서 builder pull 이 오래 걸립니다.", s3),
      sc("pod 가 지워지면 안에 쌓은 Gradle 캐시도 함께 사라집니다.", s4),
      sc("캐시 볼륨이나 원격 캐시에 두면 새 pod 가 그대로 받아 씁니다.", s5),
    ];
  },
};
