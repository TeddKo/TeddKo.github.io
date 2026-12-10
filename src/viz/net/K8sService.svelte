<script lang="ts">
  import NetPlayer from "./NetPlayer.svelte";
  import { viz } from "./k8sService.ts";
</script>

<NetPlayer {viz} />
