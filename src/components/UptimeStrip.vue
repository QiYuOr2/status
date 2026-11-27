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
  <div @mouseleave="activeIndex = null">
    <div class="relative">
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
          class="h-7 w-full cursor-pointer rounded-[3px] transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
          :class="[
            barColorClass(day.status),
            activeIndex !== null && activeIndex !== index ? 'opacity-40' : 'opacity-100',
          ]"
          @mouseenter="activeIndex = index"
          @focus="activeIndex = index"
          @blur="activeIndex = null"
        />
      </div>

      <div
        v-if="activeDay"
        class="pointer-events-none absolute top-full z-20 mt-2 w-56 rounded-[6px] border border-border-strong bg-popover px-3.5 py-2.5 shadow-sm"
        :class="tooltipAlignClass"
      >
        <div class="flex items-center justify-between gap-3">
          <span class="text-[13px] font-medium text-foreground">
            {{ formatDayLabel(activeDay.date, todayStr) }}
          </span>
        </div>

        <div class="mt-1.5 flex items-center justify-between gap-3">
          <span class="text-[13px] font-medium" :class="statusTextClass(activeDay.status)">
            {{ statusLabel(activeDay.status) }}
          </span>
          <span class="font-mono text-[13px] font-medium text-foreground tabular-nums">
            {{ formatUptime(activeDay.uptimePercent) }}
          </span>
        </div>

        <div
          v-if="activeDay.checks > 0"
          class="mt-1.5 flex items-center justify-between gap-3 border-t border-border pt-1.5 text-[12px] text-muted-foreground tabular-nums"
        >
          <span>{{ activeDay.checks }} 次 · {{ activeDay.downChecks }} 失败</span>
          <span class="font-mono">{{ formatLatency(activeDay.avgLatencyMs) }}</span>
        </div>
      </div>
    </div>

    <div class="mt-2 flex items-center justify-between text-[12px] text-muted-foreground">
      <span>30 天前</span>
      <span>今天</span>
    </div>
  </div>
</template>
