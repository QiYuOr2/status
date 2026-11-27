<script setup lang="ts">
import { computed, ref } from "vue";

import type { DailyBucket, ServiceStatus } from "@shared/types";
import { formatDayLabel, formatLatency, formatUptime, statusLabel } from "@/utils/format";

const props = defineProps<{
  days: DailyBucket[];
}>();

const activeIndex = ref<number | null>(null);

const todayStr = computed(() => props.days[props.days.length - 1]?.date ?? "");
const activeDay = computed(() =>
  activeIndex.value !== null ? (props.days[activeIndex.value] ?? null) : null,
);

const tooltipAlignClass = computed(() => {
  if (activeIndex.value === null) return "left-1/2 -translate-x-1/2";
  if (activeIndex.value < 5) return "left-0";
  if (activeIndex.value > props.days.length - 6) return "right-0";
  return "left-1/2 -translate-x-1/2";
});

function barColorClass(status: ServiceStatus): string {
  switch (status) {
    case "operational":
      return "bg-status-ok";
    case "degraded":
      return "bg-status-degraded";
    case "down":
      return "bg-status-down";
    case "nodata":
      return "bg-status-nodata";
  }
}

function statusTextClass(status: ServiceStatus): string {
  switch (status) {
    case "operational":
      return "text-status-ok-text";
    case "degraded":
      return "text-status-degraded-text";
    case "down":
      return "text-status-down-text";
    case "nodata":
      return "text-muted-foreground";
  }
}
</script>

<template>
  <div class="relative" @mouseleave="activeIndex = null">
    <div
      class="grid gap-1"
      :style="{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }"
      role="list"
      aria-label="30 天可用率记录"
    >
      <button
        v-for="(day, index) in days"
        :key="day.date"
        type="button"
        role="listitem"
        :aria-label="`${day.date} ${statusLabel(day.status)} ${formatUptime(day.uptimePercent)}`"
        class="h-8 w-full cursor-pointer rounded-[8px] transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="[
          barColorClass(day.status),
          activeIndex !== null && activeIndex !== index ? 'opacity-45' : 'opacity-100',
        ]"
        @mouseenter="activeIndex = index"
        @focus="activeIndex = index"
        @blur="activeIndex = null"
      />
    </div>

    <div
      v-if="activeDay"
      class="pointer-events-none absolute bottom-full z-20 mb-2 w-60 rounded-[12px] border border-border bg-popover px-4 py-3 shadow-xs"
      :class="tooltipAlignClass"
    >
      <div class="flex items-center justify-between gap-4">
        <span class="text-[14px] font-medium text-foreground">
          {{ formatDayLabel(activeDay.date, todayStr) }}
        </span>
      </div>

      <div class="mt-2 flex items-center justify-between gap-4">
        <span class="text-[14px] font-medium" :class="statusTextClass(activeDay.status)">
          {{ statusLabel(activeDay.status) }}
        </span>
        <span class="font-mono text-[14px] font-medium text-foreground tabular-nums">
          {{ formatUptime(activeDay.uptimePercent) }}
        </span>
      </div>

      <div
        v-if="activeDay.checks > 0"
        class="mt-2 flex items-center justify-between gap-4 text-[14px] text-muted-foreground tabular-nums"
      >
        <span>{{ activeDay.checks }} 次 · {{ activeDay.downChecks }} 失败</span>
        <span class="font-mono">{{ formatLatency(activeDay.avgLatencyMs) }}</span>
      </div>
    </div>

    <div class="mt-2 flex items-center justify-between text-[14px] text-muted-foreground">
      <span>30 天前</span>
      <span>今天</span>
    </div>
  </div>
</template>
