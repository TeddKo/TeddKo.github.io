import {
  arrow,
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];

export const COLLAB = { dao: 3, detector: 1, parser: 5, engine: 1, source: 1 };
export const MUTEX_NAMES = [
  "문서 캐시",
  "페이지 나누기 이어 가기",
  "EPUB 락 맵 보호",
  "EPUB 임시 사본",
  "EPUB 가져오기 커서",
  "CBZ 임시 파일",
];
export const MUTEX = MUTEX_NAMES.length;
export const REASONS = ["가져오기", "페이지 나누기", "폴더 관리"];
export const DUP_RULES = ["공백 제거", "빈 검색어", "limit 하한"];

const KINDS = [
  ...Array(COLLAB.dao).fill("DAO"),
  ...Array(COLLAB.detector).fill("감지기"),
  ...Array(COLLAB.parser).fill("파서"),
  ...Array(COLLAB.engine).fill("엔진"),
  ...Array(COLLAB.source).fill("소스"),
] as string[];

const dot = (p: Pt, cls = "act") => circle(p[0], p[1], 6, cls);
const walk = (a: Pt, b: Pt, n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as Pt);
const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});
const head = (s: string) => text(16, 20, s, "h", "start");

const SMALL = [
  ["ReaderRepositoryImpl", "위치 저장"],
  ["DocumentFormatDetector", "형식 판별"],
  ["TextPageLayoutEngine", "페이지 경계"],
];
const cx = (i: number) => 130 + i * 210;

function scene1(): Scene {
  const frame = (hit: number, d: Pt | null, flash: number) => {
    let g = head("클래스마다 변경 이유 하나");
    for (let i = 0; i < 3; i++) {
      const on = i < hit || i === flash;
      g +=
        rect(cx(i) - 70, 40, 140, 26, "box", 6) +
        text(cx(i), 57, SMALL[i][1] + " 변경", "sm") +
        rect(cx(i) - 95, 120, 190, 70, on ? "cmp" : "box", 8) +
        text(cx(i), 146, SMALL[i][0], "sm b") +
        text(cx(i), 168, SMALL[i][1], "sm mut");
      if (on) g += text(cx(i), 214, "변경 이유 1", "sm hot b");
    }
    return g + (d ? dot(d) : "");
  };
  const steps: string[] = [frame(0, null, -1)];
  for (let i = 0; i < 3; i++) {
    const w = walk([cx(i), 68], [cx(i), 118], 4);
    w.forEach((p, k) => steps.push(frame(i, p, k === 3 ? i : -1)));
  }
  steps.push(frame(3, null, -1));
  return sc(
    "위치 저장과 형식 판별은 각 클래스가 하나만 맡고, 페이지 경계는 TextPageLayoutEngine 한 곳에서만 정합니다.",
    steps
  );
}

const SX = (i: number) => 206 + (i % 6) * 74;
const SY = (i: number) => 76 + Math.floor(i / 6) * 36;

function scene2(): Scene {
  const frame = (n: number, ds: Pt[], mx: number) => {
    let g =
      head("생성자 인자와 Mutex") +
      rect(16, 60, 150, 120, "box", 8) +
      text(91, 80, "ReaderRepositoryImpl", "sm b") +
      rect(36, 100, 110, 28, "cmp", 5) +
      text(91, 118, "DAO", "sm") +
      text(91, 154, "생성자 인자 1", "sm hot b") +
      rect(190, 30, 474, 212, "box", 8) +
      text(202, 232, "DocumentRepositoryImpl · 3507줄", "sm b", "start") +
      text(652, 232, "생성자 인자 " + n + " / 11", "sm hot b", "end");
    for (let i = 0; i < 11; i++)
      g +=
        i < n
          ? rect(SX(i), SY(i), 66, 28, "cmp", 5) +
            text(SX(i) + 33, SY(i) + 18, KINDS[i], "sm")
          : rect(SX(i), SY(i), 66, 28, "off", 5);
    for (let i = 0; i < MUTEX; i++)
      if (i < mx) {
        const x = 206 + (i % 3) * 152;
        const y = 152 + Math.floor(i / 3) * 28;
        g +=
          rect(x, y, 146, 24, "bluebox", 5) +
          text(x + 73, y + 16, MUTEX_NAMES[i], "sm inv");
      }
    if (mx > 0) g += text(206, 218, "Mutex " + mx, "sm blue b", "start");
    return g + ds.map(p => dot(p)).join("");
  };
  const steps: string[] = [frame(0, [], 0)];
  for (let i = 0; i < 11; i += 2) {
    const idx = i + 1 < 11 ? [i, i + 1] : [i];
    const w = idx.map(j => walk([427, 14], [SX(j) + 33, SY(j) - 2], 2));
    steps.push(
      frame(
        i,
        w.map(x => x[0]),
        0
      )
    );
    steps.push(
      frame(
        i + idx.length,
        w.map(x => x[1]),
        0
      )
    );
  }
  for (const m of [2, 4, 6]) steps.push(frame(11, [], m));
  return sc(
    "ReaderRepositoryImpl 의 생성자 인자는 1개이고, DocumentRepositoryImpl 은 11개에 Mutex 가 6개입니다.",
    steps
  );
}

function scene3(): Scene {
  const frame = (hit: number, d: Pt | null, flash: boolean) => {
    let g = head("변경 이유 셋");
    for (let i = 0; i < 3; i++)
      g +=
        rect(150 + i * 190 - 70, 34, 140, 26, "box", 6) +
        text(150 + i * 190, 51, REASONS[i] + " 변경", "sm");
    g +=
      rect(170, 110, 340, 80, flash ? "cmp" : "box", 8) +
      text(340, 142, "DocumentRepositoryImpl", "sm b") +
      text(340, 166, "변경 이유 " + hit, "sm hot b");
    return g + (d ? dot(d) : "");
  };
  const steps: string[] = [frame(0, null, false)];
  for (let i = 0; i < 3; i++) {
    const w = walk([150 + i * 190, 62], [220 + i * 120, 108], 4);
    w.forEach((p, k) => steps.push(frame(k === 3 ? i + 1 : i, p, k === 3)));
  }
  return sc(
    "가져오기, 페이지 나누기, 폴더 관리 변경이 모두 같은 클래스로 들어옵니다.",
    steps
  );
}

function scene4(): Scene {
  const frame = (a: boolean, b: boolean, d: Pt[], n: number) => {
    let g =
      head("같은 규칙이 두 곳") +
      circle(340, 30, 6, "act") +
      text(356, 34, "규칙 변경", "sm mut", "start");
    const box = (x: number, title: string, on: boolean) => {
      g +=
        rect(x, 70, 280, 100, on ? "cmp" : "box", 8) +
        text(x + 14, 156, title, "sm b", "start");
      DUP_RULES.forEach((r, i) => {
        g +=
          rect(x + 14 + i * 88, 90, 80, 30, on ? "bluebox" : "box", 5) +
          text(x + 54 + i * 88, 109, r, on ? "sm inv" : "sm");
      });
    };
    box(30, "SearchDocumentUseCase", a);
    box(370, "SearchRepositoryImpl", b);
    g += arrow(312, 140, 368, 140, "wire") + text(340, 132, "넘김", "sm mut");
    g += text(340, 214, "고칠 곳 " + n, "sm hot b");
    return g + d.map(p => dot(p)).join("");
  };
  const to1 = walk([340, 38], [172, 86], 5);
  const to2 = walk([340, 38], [512, 86], 5);
  const steps: string[] = [frame(false, false, [], 0)];
  to1.forEach((p, i) => steps.push(frame(false, false, [p, to2[i]], 0)));
  steps.push(frame(true, false, [], 1));
  steps.push(frame(true, true, [], 2));
  return sc(
    "공백 제거, 빈 검색어, limit 하한 규칙이 두 클래스에 같이 있어 고칠 곳이 둘입니다.",
    steps
  );
}

export const viz: NetViz = {
  title: "SRP: 변경의 이유가 몇 개인가",
  label:
    "클래스마다 변경 이유가 하나인 경우, DocumentRepositoryImpl 의 생성자 인자 11개와 변경 이유 셋, 두 클래스에 중복된 검색어 정규화 규칙",
  W: 680,
  H: 250,
  scenes: () => [scene1(), scene2(), scene3(), scene4()],
};
