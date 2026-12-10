import {
  arrow,
  line,
  lerp,
  path,
  rect,
  text,
  tween,
  type Scene,
} from "./svg.ts";

export const W = 680;
export const H = 250;

export type Kind = "cat" | "dog" | "num" | "ghost" | "plain";
const FILL: Record<Kind, string> = {
  cat: "bluebox",
  dog: "act",
  num: "box",
  ghost: "off",
  plain: "box",
};

export const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 값 하나를 나타내는 알약 칩. */
export const chip = (
  x: number,
  y: number,
  label: string,
  kind: Kind = "plain"
) => {
  const w = Math.max(34, label.length * 8 + 14);
  const cls =
    kind === "cat" || kind === "dog"
      ? "sm b inv"
      : kind === "ghost"
        ? "sm b mut"
        : "sm b";
  return (
    rect(x - w / 2, y - 11, w, 22, FILL[kind], 11) + text(x, y + 4, label, cls)
  );
};

export const head = (s: string) => text(340, 16, s, "b");

export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "panel"
) => rect(x, y, w, h, cls, 8) + text(x + w / 2, y + 18, label, "b");

export const tick = (x: number, y: number) =>
  path(
    "M" +
      (x - 8) +
      " " +
      y +
      " L" +
      (x - 2) +
      " " +
      (y + 7) +
      " L" +
      (x + 9) +
      " " +
      (y - 8),
    "wire blue"
  );

export const cross = (x: number, y: number) =>
  line(x - 7, y - 7, x + 7, y + 7, "wire hot") +
  line(x - 7, y + 7, x + 7, y - 7, "wire hot");

/** 진행도 f 에서 목적지까지 가는 비율. ok 가 아니면 끝에 닿은 뒤 튕겨 돌아온다. */
export const along = (f: number, ok: boolean) =>
  ok ? f : f < 0.5 ? f * 2 : (1 - f) * 2;

export const scene = (
  caption: string,
  n: number,
  fr: (f: number) => string,
  stepMs = 120
): Scene => {
  const steps = tween(n, fr);
  return { svg: steps[n - 1], steps, stepMs, caption };
};

export type Lane = {
  src: string;
  dst: string;
  sub: string;
  chip: string;
  kind: Kind;
  ok: boolean;
  /** 통과하지만 끝에 경고(warn)나 실패(fail) 표시가 붙는다. ok 가 true 일 때만 쓴다. */
  end?: "warn" | "fail";
};

/** 칩 하나가 왼쪽 상자에서 오른쪽 상자로 가고, 통과하면 안착, 아니면 튕겨 돌아온다. */
export function lane(f: number, cy: number, o: Lane): string {
  const y = cy - 35;
  const a = along(f, o.ok);
  const x = lerp(115, o.ok ? 565 : 495, a);
  const dstCls = o.end
    ? o.end === "fail" && f >= 1
      ? "off"
      : "panel"
    : o.ok
      ? f >= 1
        ? "cmp"
        : "panel"
      : f >= 0.5
        ? "off"
        : "panel";
  const markX = 340;
  const mark = o.end
    ? f >= 0.95
      ? o.end === "warn"
        ? text(markX, cy - 6, "!", "h hot")
        : cross(markX, cy - 14)
      : ""
    : o.ok
      ? f >= 0.95
        ? tick(markX, cy - 14)
        : ""
      : f >= 0.5
        ? cross(markX, cy - 14)
        : "";
  return (
    node(20, y, 190, 70, o.src) +
    node(470, y, 190, 70, o.dst, dstCls) +
    arrow(210, cy, 468, cy, "wire") +
    text(565, y + 86, o.sub, "sm mut") +
    mark +
    chip(x, cy + 8, o.chip, o.kind)
  );
}

export type RW = {
  box: string;
  inside: [string, Kind][];
  read?: { label: string; chip: [string, Kind] };
  write: { label: string; chip: [string, Kind]; ok: boolean };
};

/** 목록 상자에서 꺼내는 쪽(왼쪽)과 넣는 쪽(오른쪽)을 차례로 보여 준다. */
export function rw(f: number, o: RW): string {
  const readF = o.read ? clamp(f * 2) : 1;
  const writeF = o.read ? clamp((f - 0.5) * 2) : f;
  const wok = o.write.ok;
  const wx = lerp(585, wok ? 420 : 480, along(writeF, wok));
  let g = node(235, 45, 210, 110, o.box);
  if (o.read)
    g += node(20, 60, 150, 90, o.read.label, readF >= 1 ? "cmp" : "panel");
  g += node(510, 60, 150, 90, o.write.label);
  o.inside.forEach((c, i) => (g += chip(290 + i * 65, 125, c[0], c[1])));
  if (o.read) {
    g += chip(lerp(290, 95, readF), 125, o.read.chip[0], o.read.chip[1]);
    if (readF >= 1) g += tick(95, 172);
  }
  g += chip(wx, 125, o.write.chip[0], o.write.chip[1]);
  if (wok && writeF >= 1) g += tick(585, 172);
  if (!wok && writeF >= 0.5) g += cross(585, 172);
  return g;
}

/** 선언 한 번(once)과 사용처마다 붙이기를 비교한다. */
export function uses(f: number, once: boolean): string {
  const bx = 470;
  const bw = 190;
  const ys = [45, 108, 171];
  const badge = once ? "out T" : "? extends";
  let g =
    node(20, 90, 170, 70, once ? "Kotlin" : "Java") +
    chip(105, 135, badge, "cat");
  const fly: string[] = [];
  ys.forEach((y, i) => {
    const s = clamp(f * 3 - i);
    g += line(190, 125, bx, y + 22, "wire faint");
    g += rect(bx, y, bw, 44, s >= 1 ? "cmp" : "panel", 8);
    g += text(bx + bw - 12, y + 27, "사용처 " + (i + 1), "sm b", "end");
    const tx = bx + 60;
    const px = lerp(105, tx, s);
    const py = lerp(135, y + 22, s);
    if (once) {
      if (s > 0 && s < 1)
        fly.push(
          '<circle cx="' + px + '" cy="' + py + '" r="5" class="act" />'
        );
    } else if (s > 0) fly.push(chip(px, py, badge, "cat"));
  });
  return g + fly.join("");
}

export type Row = { cy: number; from: string; to: string; kTo: Kind };

/** 칩이 문 (gate) 을 지나면 이름표와 색이 바뀐다. */
export function gate(
  f: number,
  rows: Row[],
  srcLabel: string,
  dstLabel: string,
  gateLabel: string
): string {
  const top = rows[0].cy - 40;
  const bot = rows[rows.length - 1].cy + 30;
  const x = lerp(110, 540, f);
  const past = x >= 310;
  let g =
    node(20, top, 180, bot - top, srcLabel) +
    node(420, top, 240, bot - top, dstLabel) +
    line(310, top, 310, bot, "wire dash");
  if (gateLabel) g += text(310, top - 6, gateLabel, "sm mut");
  rows.forEach(
    r => (g += chip(x, r.cy, past ? r.to : r.from, past ? r.kTo : "plain"))
  );
  return g;
}
