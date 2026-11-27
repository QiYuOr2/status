<script setup lang="ts">
import { Moon, Refresh, Sun } from "reicon-vue";

import type { ThemeMode } from "@/composables/useTheme";
import { formatRelativeTime } from "@/utils/format";

import IconBox from "./IconBox.vue";

defineProps<{
  generatedAt: string | null;
  nowMs: number;
  refreshing: boolean;
  theme: ThemeMode;
}>();

const emit = defineEmits<{
  refresh: [];
  toggleTheme: [];
}>();
</script>

<template>
  <header class="group flex items-center justify-between gap-4">
    <a
      href="/"
      class="rounded-[4px] text-[18px] font-semibold tracking-[-0.015em] text-foreground transition-opacity hover:opacity-80"
    >
      status.qiyuor2.me
    </a>

    <div class="flex items-center gap-3">
      <span
        v-if="generatedAt"
        class="text-[13px] text-muted-foreground tabular-nums"
        :title="generatedAt"
      >
        更新于 {{ formatRelativeTime(generatedAt, nowMs) }}
      </span>

      <div
        class="flex items-center gap-1 opacity-65 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <button
          type="button"
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
          aria-label="刷新状态"
          title="刷新状态"
          :disabled="refreshing"
          @click="emit('refresh')"
        >
          <IconBox :icon="Refresh" :spin="refreshing" />
        </button>

        <button
          type="button"
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
          :aria-label="theme === 'dark' ? '切换浅色外观' : '切换深色外观'"
          :title="theme === 'dark' ? '切换浅色外观' : '切换深色外观'"
          @click="emit('toggleTheme')"
        >
          <IconBox :icon="theme === 'dark' ? Sun : Moon" />
        </button>
      </div>
    </div>
  </header>
</template>
