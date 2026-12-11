import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, basename, join } from "node:path";
import { pathToFileURL } from "node:url";

const run = promisify(execFile);
const CACHE = join(dirname(new URL(import.meta.url).pathname), "..", ".cache", "viz-gif");
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FONTS = join(CACHE, "fonts");
const PRETENDARD =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2";
const GSC_CSS = "https://fonts.googleapis.com/css2?family=Google+Sans+Code:wght@400;700";
const PAGE_W = 700;

const [modPath, outGif] = process.argv.slice(2);
if (!modPath || !outGif) {
  process.stderr.write("usage: node --experimental-strip-types scripts/render-viz-gif.ts <src/viz/net/x.ts> <out.gif>\n");
  process.exit(1);
}

/** 폰트는 처음 한 번만 받아 캐시에 둔다. 실패하면 CSS 의 시스템 폰트 폴백이 쓰인다. */
async function download(url: string, file: string) {
  if (existsSync(file)) return;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 Chrome/131" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}
mkdirSync(FONTS, { recursive: true });
try {
  await download(PRETENDARD, join(FONTS, "PretendardVariable.woff2"));
  const css = await (await fetch(GSC_CSS, { headers: { "User-Agent": "Mozilla/5.0 Chrome/131" } })).text();
  for (const w of ["400", "700"]) {
    const block = css.split("/* latin */").pop()!.split("@font-face").find(b => b.includes(`font-weight: ${w}`));
    const url = /url\((https:[^)]+)\)/.exec(block ?? css)?.[1];
    if (url) await download(url, join(FONTS, `gsc-${w}.woff2`));
  }
} catch (e) {
  process.stderr.write(`font download failed, using system fonts: ${e}\n`);
}

const dir = dirname(modPath);
const { viz } = await import(pathToFileURL(modPath).href);
const { DEFS } = await import(pathToFileURL(join(dir, "svg.ts")).href);
const css = readFileSync(join(dir, "net.css"), "utf8");
const scenes = viz.scenes();
const name = basename(outGif, ".gif");
const outDir = join(CACHE, "out", name);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const font = (file: string, family: string, weight: string) =>
  `@font-face{font-family:"${family}";font-weight:${weight};src:url("file://${FONTS}/${file}") format("woff2");}`;

const page = (s: { svg: string; caption: string }) => `<!doctype html><html><head><meta charset="utf-8"><style>
${font("PretendardVariable.woff2", "Pretendard Variable", "45 920")}
${font("gsc-400.woff2", "Google Sans Code", "400")}
${font("gsc-700.woff2", "Google Sans Code", "700")}
:root{--viz-ink:#1d1d1f;--viz-muted:#6e6e73;--viz-rule:#d2d2d7;--viz-accent:#7c3aed;--viz-blue:#0066cc;--viz-tint:rgba(124,58,237,.08);--background:#ffffff;
--font-app:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo",sans-serif;--font-mono:"Google Sans Code",ui-monospace,Menlo,monospace;}
*{box-sizing:border-box}
html,body{margin:0;display:flow-root;background:#fff;width:${PAGE_W}px;font-family:var(--font-app);color:#1d1d1f}
h1{margin:18px 0 0;text-align:center;font-size:18px;font-weight:700;line-height:1.4}
.panel{margin:14px 10px 0;border:1px solid #d2d2d7;border-radius:8px;padding:10px}
.cap{margin:14px 20px;text-align:center;font-size:14px;font-weight:600;line-height:1.45;min-height:calc(2 * 1.45em);word-break:keep-all;overflow-wrap:anywhere}
${css}
</style></head><body><h1>${esc(viz.title)}</h1>
<div class="panel"><svg class="net-svg" viewBox="0 0 ${viz.W} ${viz.H}">${DEFS}${s.svg}</svg></div>
<div class="cap">${esc(s.caption)}</div>
<script>document.title=String(Math.ceil(document.body.getBoundingClientRect().height))</script></body></html>`;

const chrome = (args: string[]) =>
  run(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--virtual-time-budget=2000", ...args], { maxBuffer: 1 << 26 });

async function pool<T>(n: number, items: T[], fn: (x: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const i = next++; await fn(items[i], i); } }));
}

const pad = (i: number) => String(i).padStart(2, "0");
type Frame = { html: string; scene: number; last: boolean };
const frames: Frame[] = [];
scenes.forEach((s: any, i: number) => {
  const steps: string[] = s.steps ?? [s.svg];
  steps.forEach((svg, k) => {
    const p = join(outDir, pad(i) + "_" + pad(k) + ".html");
    writeFileSync(p, page({ svg, caption: s.caption }));
    frames.push({ html: p, scene: i, last: k === steps.length - 1 });
  });
});
const htmls = frames.map(f => f.html);

const heights: number[] = [];
await pool(6, frames.filter(f => f.last), async f => {
  const { stdout } = await chrome(["--window-size=" + PAGE_W + ",2000", "--dump-dom", "file://" + f.html]);
  heights[f.scene] = Number(/<title>(\d+)<\/title>/.exec(stdout)?.[1]);
});
const H = Math.max(...heights);
await pool(6, htmls, async (h) => {
  await chrome(["--window-size=" + PAGE_W + "," + H, "--screenshot=" + h.replace(".html", ".png"), "file://" + h]);
});

const dur = (i: number) => (i === scenes.length - 1 ? 3.2 : scenes[i].caption.length > 40 ? 2.2 : 1.6);
const png = (f: Frame) => f.html.replace(".html", ".png");
const delay = (f: Frame) => (f.last ? dur(f.scene) : ((scenes[f.scene].stepMs ?? 140) * 1.5) / 1000);
const list = frames.map(f => `file '${png(f)}'\nduration ${delay(f)}`).join("\n") + `\nfile '${png(frames[frames.length - 1])}'\n`;
writeFileSync(join(outDir, "list.txt"), list);
await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(outDir, "list.txt"),
  "-vf", "split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
  "-fps_mode", "vfr", "-loop", "0", outGif]);
process.stdout.write(`${scenes.length} scenes, ${PAGE_W}x${H}, heights ${[...new Set(heights)].join("/")} -> ${outGif}\n`);