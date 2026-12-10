import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";

const chip = (x: number, y: number, w: number, s: string, cls = "box") =>
  rect(x - w / 2, y - 11, w, 22, cls, 6) +
  text(x, y + 4, s, cls === "act" ? "sm b inv" : "sm b");

const mono = (x: number, y: number, w: number, s: string, cls = "box") =>
  rect(x - w / 2, y - 11, w, 22, cls, 6) +
  text(x, y + 4, s, cls === "act" ? "mono sm b inv" : "mono sm b");

const clamp = (v: number) => Math.max(0, Math.min(1, v));

function comments(k: number): string {
  const go = clamp(k / 4);
  const back = clamp((k - 5) / 4);
  const x = lerp(60, 235, go) - lerp(0, 145, back);
  const err = k >= 4 && k <= 7;
  return (
    text(16, 28, "JSON 파서에 닿으면", "h", "start") +
    rect(300, 45, 100, 160, err ? "cmp" : "box", 8) +
    text(350, 130, err ? "파싱 오류" : "JSON 파서", err ? "b hot" : "b") +
    chip(x, 70, 120, "주석·쉼표 포함", k > 4 ? "off" : "box") +
    chip(lerp(60, 520, k / 9), 180, 80, "정상 문서", "cmp")
  );
}

function schema(k: number): string {
  const drop = clamp(k / 3);
  const go = clamp((k - 3) / 3);
  const out = clamp((k - 6) / 3);
  const xv = k < 7 ? lerp(60, 235, go) : lerp(235, 520, out);
  const xi = k < 7 ? lerp(60, 235, go) : lerp(235, 130, out);
  return (
    text(16, 28, "스키마는 문법 밖", "h", "start") +
    chip(xv, 105, 84, "맞는 JSON", k >= 7 ? "act" : "box") +
    chip(xi, 150, 84, "틀린 JSON", k >= 7 ? "off" : "box") +
    rect(290, 75, 120, 100, "box", 8) +
    text(350, 130, "검증기", "b") +
    chip(350, lerp(34, 60, drop), 110, "JSON Schema", "cmp") +
    (k >= 9
      ? text(520, 135, "통과", "b hot") + text(130, 175, "오류", "b hot")
      : "")
  );
}

function dates(k: number): string {
  const tx = lerp(80, 380, k / 9);
  const stuck = lerp(80, 380, 4 / 9) + 68;
  const fy = 170 + Math.max(0, k - 4) * 9;
  const bad = k >= 8;
  return (
    text(16, 28, "날짜는 문자열", "h", "start") +
    text(16, 65, "시간대 포함", "sm mut", "start") +
    text(16, 145, "시간대 빠짐", "sm mut", "start") +
    chip(tx, 90, 80, "문자열 시각", "box") +
    chip(tx + 68, 90, 56, "+09:00", "cmp") +
    chip(tx, 170, 80, "문자열 시각", "box") +
    (k <= 4
      ? chip(tx + 68, 170, 56, "+09:00", "cmp")
      : chip(stuck, fy, 56, "+09:00", "off")) +
    rect(500, 70, 120, 40, "cmp", 6) +
    text(560, 95, "수신", "b") +
    rect(500, 150, 120, 40, bad ? "act" : "cmp", 6) +
    text(560, 175, bad ? "버그" : "수신", bad ? "b inv" : "b")
  );
}

function bigint(k: number): string {
  const x = lerp(190, 470, k / 9);
  const over = x > 440;
  return (
    text(16, 28, "64비트 ID 예시", "h", "start") +
    rect(20, 60, 80, 140, "panel", 8) +
    text(60, 135, "서버", "b") +
    rect(420, 60, 240, 140, "panel", 8) +
    text(560, 78, "웹 클라이언트", "sm b") +
    rect(436, 66, 8, 128, "act", 3) +
    text(440, 54, "JSON.parse", "mono sm b hot") +
    text(130, 66, "JSON 숫자", "sm mut", "start") +
    text(130, 146, "JSON 문자열", "sm mut", "start") +
    mono(
      x,
      100,
      160,
      over ? "1234567890123456800" : "1234567890123456789",
      over ? "act" : "cmp"
    ) +
    mono(x, 180, 172, '"1234567890123456789"', "cmp")
  );
}

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 140,
  caption,
});
const fr = (n: number, fn: (k: number) => string) =>
  tween(n, t => fn(Math.round(t * n)));

export const viz: NetViz = {
  title: "JSON 이 빼 놓은 것: 주석, 스키마, 날짜, 큰 정수",
  label:
    "JSON 파서가 주석이나 마지막 쉼표가 든 문서 전체를 오류로 거부하고, 스키마는 JSON Schema 검증기가 따로 맡으며, 날짜는 시간대가 빠진 문자열이 되고, 큰 정수는 숫자로 보내면 웹 클라이언트의 JSON.parse 에서 값이 바뀌고 문자열로 보내면 그대로인 모습",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      scene(
        fr(9, comments),
        "주석이나 마지막 쉼표가 든 문서는 통째로 튕겨 나오고 정상 문서만 지나갑니다."
      ),
      scene(
        fr(9, schema),
        "스키마는 문법 밖이라 JSON Schema 가 검증기에 얹혀 맞는 값만 통과시킵니다."
      ),
      scene(
        fr(9, dates),
        "시간대가 빠진 날짜 문자열은 받는 쪽에서 버그가 됩니다."
      ),
      scene(
        fr(9, bigint),
        "숫자로 보낸 ID 는 JSON.parse 를 지나며 값이 바뀌고, 문자열 ID 는 그대로입니다."
      ),
    ];
  },
};
