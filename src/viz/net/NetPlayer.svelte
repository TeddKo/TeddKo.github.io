<script lang="ts">
  import "./net.css";
  import Player from "../Player.svelte";
  import { DEFS, type NetViz, type Scene } from "./svg.ts";

  let { viz }: { viz: NetViz } = $props();
  const frames = viz.scenes();
</script>

{#snippet frame(f: Scene)}
  <svg class="net-svg" viewBox="0 0 {viz.W} {viz.H}" style="max-width:{viz.W}px" role="img" aria-label={viz.label}>
    {@html DEFS + f.svg}
  </svg>
{/snippet}

<Player {frames} {frame} caption={f => f.caption} />
