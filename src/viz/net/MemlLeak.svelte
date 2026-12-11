<script lang="ts">
  import NetPlayer from "./NetPlayer.svelte";
  import { viz } from "./memlLeak.ts";
</script>

<NetPlayer {viz} />
