<script lang="ts">
  import NetPlayer from "./NetPlayer.svelte";
  import { viz } from "./dbmsMvcc.ts";
</script>

<NetPlayer {viz} />
