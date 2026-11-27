<script setup lang="ts">
import type { IncidentRecord } from "@shared/types";
import { formatDuration, formatShanghaiClock } from "@/utils/format";

defineProps<{
  incidents: IncidentRecord[];
  nowMs: number;
}>();

function elapsedSeconds(startedAt: string, nowMs: number): number {
  const ts = Date.parse(startedAt);
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.round((nowMs - ts) / 1000));
}
</script>

<template>
  <section v-if="incidents.length > 0" aria-label="未解决的事故">
    <div class="mb-3 flex items-center justify-between gap-4 px-0.5">
      <h2 class="text-[16px] font-semibold tracking-[-0.015em] text-foreground">未解决的事故</h2>
      <span
        class="rounded-[5px] bg-status-down-bg px-2 py-0.5 font-mono text-[12px] font-medium text-status-down-text tabular-nums"
      >
        {{ incidents.length }} 项受影响
      </span>
    </div>

    <div class="space-y-3">
      <article
        v-for="incident in incidents"
        :key="incident.id"
        :id="`incident-${incident.id}`"
        class="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-border bg-card px-5 py-4 shadow-[var(--card-shadow)] transition-colors duration-150 hover:border-border-strong sm:px-6"
      >
        <div class="flex min-w-0 items-center gap-3">
          <span
            class="h-2 w-2 shrink-0 rounded-full"
            :class="incident.severity === 'down' ? 'bg-status-down' : 'bg-status-degraded'"
            aria-hidden="true"
          />
          <span class="text-[15px] font-medium text-foreground">{{ incident.serviceName }}</span>
          <span class="truncate text-[14px] text-muted-foreground">{{ incident.summary }}</span>
        </div>

        <div
          class="flex items-center gap-4 font-mono text-[13px] text-muted-foreground tabular-nums"
        >
          <span>始于 {{ formatShanghaiClock(incident.startedAt) }}</span>
          <span
            class="font-medium"
            :class="
              incident.severity === 'down' ? 'text-status-down-text' : 'text-status-degraded-text'
            "
          >
            持续 {{ formatDuration(elapsedSeconds(incident.startedAt, nowMs)) }}
          </span>
        </div>
      </article>
    </div>
  </section>
</template>
