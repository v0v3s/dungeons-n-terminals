<script lang="ts">
  // The fonts come with the app: the same text on every system.
  import "@fontsource-variable/jetbrains-mono/wght.css";
  import "@fontsource-variable/jetbrains-mono/wght-italic.css";
  import "@fontsource-variable/inter/wght.css";
  import "@fontsource-variable/inter/wght-italic.css";
  import "../app.css";
  import { fullTextTooltips } from "../lib/overflow";
  let { children } = $props();
  $effect(() => fullTextTooltips());
</script>

{@render children()}
