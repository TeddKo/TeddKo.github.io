import { arrow, rect, text, type NetViz } from "./svg.ts";
import { box, dot, lerp, sc, seg } from "./dockerKit.ts";

type Row = [label: string, cls: string];
const PX = [20, 240, 460];
const L: Row = ["app.conf  v1", "box"];
const LOG: Row = ["b.log", "box"];
const LIB: Row = ["lib.so", "box"];

const panel = (i: number, title: string, cls = "soft", h = 176) =>
  rect(PX[i], 30, 200, h, cls, 6) + text(PX[i] + 12, 50, title, "h", "start");
const row = (i: number, j: number, r: Row) =>
  box(PX[i] + 14, 62 + j * 44, 172, 34, r[0], r[1], "mono b");
const cy = (j: number) => 62 + j * 44 + 17;

function stack(t: number): string {
  const rows = ["ADD", "COPY", "RUN", "FROM 베이스"];
  let g =
    text(20, 36, "Dockerfile 명령", "sm mut", "start") +
    text(230, 36, "이미지", "sm mut", "start");
  rows.forEach((r, i) => {
    const y = 52 + i * 48;
    const u = seg(t, (3 - i) * 0.2, (3 - i) * 0.2 + 0.35);
    g += text(20, y + 24, r, "mono b", "start");
    if (u > 0 && u < 1) g += dot(lerp(130, 226, u), y + 19);
    if (u >= 1)
      g += box(
        230,
        y,
        260,
        38,
        i === 3 ? "베이스 레이어" : "레이어",
        i === 3 ? "off" : "box"
      );
  });
  if (t >= 0.8) g += text(510, 148, "읽기 전용", "b hot", "start");
  return g;
}

function share(t: number): string {
  const names = ["앱 A", "앱 B", "앱 C … 열 개"];
  const base = t >= 0.45;
  let g = "";
  names.forEach((_, i) => {
    const u = seg(t, i * 0.15, i * 0.15 + 0.4);
    const cx = PX[i] + 100;
    if (u > 0) g += dot(cx, lerp(76, i ? 104 : 126, u), i ? "off" : "act");
  });
  names.forEach((n, i) => (g += box(PX[i], 30, 200, 44, n + " 레이어")));
  g += box(
    20,
    130,
    640,
    56,
    "공통 베이스 레이어",
    base ? "cmp" : "soft",
    base ? "b hot" : "b mut"
  );
  if (base) g += text(340, 212, "저장 1번", "b hot");
  return g;
}

function overlay(t: number): string {
  const files = [L, LOG, LIB];
  let g =
    panel(0, "lowerdir (읽기 전용)") +
    panel(1, "upperdir (쓰기 가능)") +
    panel(2, "merged (컨테이너 루트)");
  files.forEach((_, j) => {
    const u = seg(t, j * 0.25, j * 0.25 + 0.4);
    if (u > 0 && u < 1) g += dot(lerp(210, 470, u), cy(j));
  });
  files.forEach((f, j) => {
    g += row(0, j, f);
    if (seg(t, j * 0.25, j * 0.25 + 0.4) >= 1) g += row(2, j, f);
  });
  return g;
}

function cow(t: number): string {
  const c = seg(t, 0, 0.3);
  const mod = t >= 0.4;
  const p2 = seg(t, 0.55, 0.9);
  let g =
    panel(0, "lowerdir (읽기 전용)") +
    panel(1, "upperdir (쓰기 가능)") +
    panel(2, "merged (컨테이너 루트)");
  if (p2 > 0 && p2 < 1) g += dot(lerp(470, 430, p2), cy(1));
  g += row(0, 0, L) + row(0, 1, LOG) + row(0, 2, LIB);
  if (c > 0 && c < 1)
    g += box(
      lerp(PX[0] + 14, PX[1] + 14, c),
      62,
      172,
      34,
      L[0],
      "bluebox",
      "mono b"
    );
  if (c >= 1) g += row(1, 0, mod ? ["app.conf  v2", "cmp"] : L);
  if (p2 >= 1) g += row(1, 1, ["b.log 가림 표시", "off"]);
  g += row(2, 0, mod ? ["app.conf  v2", "cmp"] : L);
  if (p2 < 1) g += row(2, 1, LOG);
  g += row(2, 2, LIB);
  const label = p2 > 0 ? "삭제: whiteout" : c > 0 ? "수정: copy-on-write" : "";
  return g + text(340, 252, label, "b hot");
}

function volume(t: number): string {
  const tmp = seg(t, 0, 0.3);
  const db = seg(t, 0.15, 0.45);
  const gone = t >= 0.65;
  let g = box(
    240,
    14,
    200,
    34,
    "앱",
    gone ? "off" : "box",
    gone ? "b mut" : "b"
  );
  g +=
    rect(40, 80, 260, 110, gone ? "panel" : "soft", 6) +
    text(52, 100, "upperdir (쓰기 가능)", "h", "start");
  g +=
    rect(380, 80, 280, 110, "cmp", 6) +
    text(392, 100, "볼륨 db-data", "h", "start");
  if (tmp >= 1 && !gone)
    g += box(54, 120, 200, 34, "임시 파일", "box", "mono b");
  if (db >= 1) g += box(394, 120, 240, 34, "db 파일", "cmp", "mono b hot");
  if (tmp > 0 && tmp < 1)
    g += dot(lerp(290, 154, tmp), lerp(48, 134, tmp), "act");
  if (db > 0 && db < 1) g += dot(lerp(390, 514, db), lerp(48, 134, db), "act");
  if (gone) g += text(340, 66, "컨테이너 삭제", "b hot");
  return g + text(340, 228, gone ? "볼륨의 파일은 남음" : "", "b hot");
}

function size(t: number): string {
  const p1 = seg(t, 0, 0.35);
  const p2 = seg(t, 0.4, 0.65);
  const p3 = seg(t, 0.7, 1);
  let g =
    text(20, 44, "RUN  파일 받기", "mono b", "start") +
    text(20, 104, "RUN  파일 삭제", "mono b", "start");
  g += rect(220, 24, 420, 30, "panel", 6);
  if (p1 > 0) g += rect(220, 24, 420 * p1, 30, "cmp", 6);
  if (p1 >= 1) g += text(430, 44, "받은 파일 포함", "sm b hot");
  if (p2 >= 1)
    g +=
      box(220, 84, 40, 30, "", "off") +
      text(272, 104, "가림 표시만", "sm mut", "start");
  g +=
    text(20, 174, "이미지 크기", "b", "start") +
    rect(220, 156, 420, 28, "panel", 6);
  if (p1 > 0) g += rect(220, 156, 380 * p1, 28, "cmp", 6);
  if (p1 >= 1) g += text(410, 175, "레이어 1", "sm b hot");
  if (p3 > 0) g += rect(600, 156, 14 * p3, 28, "off", 6);
  if (p2 > 0 && p2 < 1) g += dot(lerp(170, 232, p2), 100, "act");
  if (p3 > 0 && p3 < 1) g += dot(lerp(240, 607, p3), lerp(114, 170, p3), "act");
  if (p3 >= 1)
    g +=
      text(607, 204, "레이어 2", "sm mut") +
      text(340, 236, "삭제해도 줄지 않음", "b hot");
  return g;
}

export const viz: NetViz = {
  title: "이미지는 읽기 전용 레이어, 컨테이너는 그 위의 쓰기 층",
  label:
    "Dockerfile 명령이 읽기 전용 레이어를 쌓고, overlayfs 가 lowerdir 와 upperdir 를 merged 로 합치며 copy-on-write 와 whiteout, 컨테이너 삭제와 볼륨, 레이어 크기가 줄지 않는 과정",
  W: 680,
  H: 290,
  scenes: () => [
    sc(
      "Dockerfile 의 RUN, COPY, ADD 가 대체로 읽기 전용 레이어 하나씩을 쌓습니다.",
      stack,
      8
    ),
    sc(
      "같은 베이스를 쓰는 앱 열 개를 받아도 베이스 레이어는 한 번만 저장됩니다.",
      share,
      7
    ),
    sc(
      "overlayfs 가 lowerdir 와 upperdir 를 합쳐 merged 하나로 보여 줍니다.",
      overlay,
      7
    ),
    sc(
      "수정한 파일은 통째로 upper 에 복사된 뒤 고쳐지고 삭제한 파일은 upper 의 가림 표시로 가려집니다.",
      cow,
      9
    ),
    sc(
      "컨테이너가 사라지면 upper 도 사라지고 볼륨에 둔 파일만 남습니다.",
      volume,
      7
    ),
    sc(
      "앞 레이어에 받은 파일이 있으므로 다음 RUN 에서 지워도 이미지 크기는 줄지 않습니다.",
      size,
      8
    ),
  ],
};
