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
      return "bg-status-ok";
    case "degraded":
      return "bg-status-degraded";
    case "down":
      return "bg-status-down";
    case "nodata":
      return "bg-status-nodata";
  }
});
</script>

<template>
  <section
    aria-label="全局服务状态"
    class="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-border bg-surface px-8 py-6"
  >
    <div class="flex items-center gap-4">
      <span class="h-3 w-3 shrink-0 rounded-full" :class="dotClass" aria-hidden="true" />
      <h1 class="text-[18px] font-semibold tracking-[-0.015em] text-foreground">
        {{ overallStatusTitle(overallStatus) }}
      </h1>
    </div>

    <div class="flex items-center gap-6 font-mono text-[14px] text-muted-foreground tabular-nums">
      <span v-if="activeServices.length > 0">
        {{ operationalCount }}/{{ activeServices.length }} 正常
      </span>
      <span v-if="unconfiguredCount > 0">{{ unconfiguredCount }} 待配置</span>
      <span v-if="aggregateUptime !== null" class="font-medium text-foreground">
        {{ formatUptime(aggregateUptime) }}
      </span>
    </div>
  </section>
</template>
