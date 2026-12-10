<script lang="ts">
  import NetPlayer from "./NetPlayer.svelte";
  import { viz } from "./cqrsOutbox.ts";
</script>

<NetPlayer {viz} />
