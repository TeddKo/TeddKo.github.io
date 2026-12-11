import { circle, path, rect, text } from "./svg.ts";

export type Kind = "Circle" | "Square" | "Triangle" | "Pentagon";

/** 하위 타입마다 모양과 색이 다른 칩. */
export function glyph(k: Kind, x: number, y: number, r = 9): string {
  if (k === "Circle") return circle(x, y, r, "act");
  if (k === "Square") return rect(x - r, y - r, 2 * r, 2 * r, "box", 2);
  if (k === "Triangle")
    return path(
      `M${x} ${y - r}L${x + r} ${y + r}L${x - r} ${y + r}Z`,
      "bluebox"
    );
  const p = Array.from({ length: 5 }, (_, i) => {
    const a = ((-90 + 72 * i) * Math.PI) / 180;
    return `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`;
  });
  return path(`M${p.join("L")}Z`, "cmp");
}

export const badge = (x: number, y: number, ok: boolean) =>
  rect(x, y, 84, 20, ok ? "bluebox" : "act", 5) +
  text(x + 42, y + 14, ok ? "컴파일 통과" : "컴파일 오류", "sm b inv");
