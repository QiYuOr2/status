<script setup lang="ts">
import { ArrowUpRight, SignalStream } from "reicon-vue";

import IconBox from "./IconBox.vue";

defineProps<{
  intervalMinutes: number;
}>();
</script>

<template>
  <footer
    class="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-[13px] text-muted-foreground"
  >
    <span class="tabular-nums">每 {{ intervalMinutes }} 分钟探测</span>

    <div class="flex items-center gap-5">
      <a
        href="/api/feed.atom"
        class="inline-flex items-center gap-1 rounded-[4px] transition-colors hover:text-foreground"
      >
        <IconBox :icon="SignalStream" />
        <span>Atom</span>
      </a>

      <a
        href="https://github.com/QiYuOr2/status"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 rounded-[4px] transition-colors hover:text-foreground"
      >
        <span>GitHub</span>
        <IconBox :icon="ArrowUpRight" />
      </a>
    </div>
  </footer>
</template>
