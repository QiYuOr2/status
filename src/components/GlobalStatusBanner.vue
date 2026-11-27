<script setup lang="ts">
import { computed } from "vue";

import type { ServiceSnapshot, ServiceStatus } from "@shared/types";
import { formatUptime, overallStatusTitle } from "@/utils/format";

const props = defineProps<{
  overallStatus: ServiceStatus;
  services: ServiceSnapshot[];
}>();

const activeServices = computed(() => props.services.filter((s) => s.status !== "nodata"));
const operationalCount = computed(
  () => activeServices.value.filter((s) => s.status === "operational").length,
);
const unconfiguredCount = computed(() => props.services.length - activeServices.value.length);

const aggregateUptime = computed(() => {
  const withData = props.services.filter((s) => s.uptime30d !== null);
  if (withData.length === 0) return null;
  const avg = withData.reduce((sum, s) => sum + (s.uptime30d ?? 0), 0) / withData.length;
  return Math.round(avg * 100) / 100;
});

const dotClass = computed(() => {
  switch (props.overallStatus) {
    case "operational":
      return "bg-status-ok ring-status-ok-bg";
    case "degraded":
      return "bg-status-degraded ring-status-degraded-bg";
    case "down":
      return "bg-status-down ring-status-down-bg";
    case "nodata":
      return "bg-status-nodata ring-status-nodata-bg";
  }
});
</script>

<template>
  <section
    aria-label="全局服务状态"
    class="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-border bg-card px-5 py-5 shadow-[var(--card-shadow)] sm:px-6"
  >
    <div class="flex items-center gap-3.5">
      <span class="h-2.5 w-2.5 shrink-0 rounded-full ring-4" :class="dotClass" aria-hidden="true" />
      <h1 class="text-[18px] font-semibold tracking-[-0.015em] text-foreground">
        {{ overallStatusTitle(overallStatus) }}
      </h1>
    </div>

    <div
      class="flex flex-wrap items-center gap-3 font-mono text-[13px] text-muted-foreground tabular-nums sm:gap-4 sm:text-[14px]"
    >
      <span v-if="activeServices.length > 0">
        {{ operationalCount }}/{{ activeServices.length }} 正常
      </span>
      <span
        v-if="activeServices.length > 0 && unconfiguredCount > 0"
        class="text-border-strong select-none"
        aria-hidden="true"
      >
        ·
      </span>
      <span v-if="unconfiguredCount > 0">{{ unconfiguredCount }} 待配置</span>
      <span
        v-if="aggregateUptime !== null"
        class="rounded-[5px] bg-surface px-2 py-0.5 font-medium text-foreground"
      >
        {{ formatUptime(aggregateUptime) }}
      </span>
    </div>
  </section>
</template>
