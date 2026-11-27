<script setup lang="ts">
import { ArrowUpRight, SignalStream } from "reicon-vue";

import IconBox from "./IconBox.vue";

defineProps<{
  intervalMinutes: number;
}>();
</script>

<template>
  <footer
    class="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8 text-[14px] text-muted-foreground"
  >
    <span class="tabular-nums">每 {{ intervalMinutes }} 分钟探测</span>

    <div class="flex items-center gap-6">
      <a
        href="/api/feed.atom"
        class="inline-flex items-center gap-1 transition-colors hover:text-foreground"
      >
        <IconBox :icon="SignalStream" />
        <span>Atom</span>
      </a>

      <a
        href="https://github.com/QiYuOr2/status"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 transition-colors hover:text-foreground"
      >
        <span>GitHub</span>
        <IconBox :icon="ArrowUpRight" />
      </a>
    </div>
  </footer>
</template>
