<script lang="ts">
  import NetPlayer from "./NetPlayer.svelte";
  import { viz } from "./kafkaDelivery.ts";
</script>

<NetPlayer {viz} />
