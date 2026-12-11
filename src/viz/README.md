# Interactive visualizations

Replace an animated GIF in a post with a Svelte player. The post stays `.md`
and its prose is untouched; the GIF `<img>` remains in the DOM as a fallback.

## Add one

1. **Module** (`src/viz/net/<name>.ts`): export one `viz` (`NetViz`: `title`,
   `label`, `W`, `H`, `scenes()`). Add numeric asserts to `scripts/check-net.ts`.
2. **Wrapper** (`src/viz/net/<Name>.svelte`): render `NetPlayer` with that `viz`,
   as the existing wrappers do. Colors come from the `--viz-*` vars set by
   `Player.svelte`; never hardcode colors, so dark mode works.
3. **Registry** (`src/viz/registry.ts`): one line, the GIF basename without
   hash or extension:
   `"sort-quick": () => import("./net/SortgQuick.svelte"),`
4. **GIF**: render it with `scripts/render-viz-gif.ts` (command below).

`src/scripts/viz.ts` (loaded by `PostLayout.astro`) finds
`#article img` whose src starts with `/<basename>.`, lazy-loads the component
near the viewport, mounts it before the img and hides the img. It unmounts on
`astro:before-swap` and re-inits on `astro:page-load`. The GIF `<img>` stays in
the DOM as a fallback.

## net group

Each module in `src/viz/net/` exports one `viz`
(`NetViz`: `title`, `label`, `W`, `H`, `scenes()`), and `NetPlayer.svelte` draws
its `scenes()`. The GIF is rendered from the same `scenes()` by
`scripts/render-viz-gif.ts` (headless Chrome + ffmpeg; set `CHROME_PATH` if
Chrome is not at the macOS default path). Fonts and frame PNGs are cached in
`.cache/viz-gif/`. Numeric asserts go in `scripts/check-net.ts`.

Motion: a `Scene` may carry `steps?: string[]` (sub-frame SVGs sharing the
caption; the last must equal `svg`) and `stepMs?` (default 140). Player plays
them at `stepMs / speed`, then dwells as usual; prev/next/seek stay per scene,
and reduced-motion shows only the last step. The GIF renderer writes every step
with its own delay (`stepMs * 1.5`). `svg.ts` has `tween`, `lerp` and
`moveAlong(points, n, draw)` to build the steps; keep the GIF under 150KB.

```bash
node --experimental-strip-types scripts/render-viz-gif.ts \
  src/viz/net/lbHashRing.ts src/assets/images/lb-modulo-vs-consistent-hash.gif
```
