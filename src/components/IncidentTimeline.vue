<script setup lang="ts">
import { computed } from "vue";

import type { IncidentRecord } from "@shared/types";
import { formatDateHeading, formatDuration, formatShanghaiClock } from "@/utils/format";

const props = defineProps<{
  incidents: IncidentRecord[];
  todayStr: string;
}>();

const resolvedIncidents = computed(() =>
  props.incidents.filter((item) => item.resolvedAt !== null),
);

const groupedByDay = computed(() => {
  const groups: Array<{ label: string; items: IncidentRecord[] }> = [];
  const map = new Map<string, IncidentRecord[]>();

  for (const item of resolvedIncidents.value) {
    const label = formatDateHeading(item.startedAt, props.todayStr);
    const list = map.get(label);
    if (list) {
      list.push(item);
    } else {
      const next = [item];
      map.set(label, next);
      groups.push({ label, items: next });
    }
  }

  return groups;
});
</script>

<template>
  <section aria-label="历史事故">
    <div class="mb-3 flex items-center justify-between gap-4 px-0.5">
      <h2 class="text-[16px] font-semibold tracking-[-0.015em] text-foreground">历史事故</h2>
      <span class="text-[13px] text-muted-foreground">最近 30 天</span>
    </div>

    <div
      v-if="groupedByDay.length === 0"
      class="rounded-[8px] border border-border bg-card px-5 py-5 text-[14px] text-muted-foreground shadow-[var(--card-shadow)] sm:px-6"
    >
      最近 30 天无事故记录
    </div>

    <div v-else class="space-y-6">
      <div v-for="group in groupedByDay" :key="group.label" class="space-y-2.5">
        <h3 class="px-0.5 text-[13px] font-medium text-muted-foreground">{{ group.label }}</h3>

        <div class="space-y-2.5">
          <article
            v-for="incident in group.items"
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
              <span class="text-[14px] font-medium text-foreground">
                {{ incident.serviceName }}
              </span>
              <span class="truncate text-[14px] text-muted-foreground">
                {{ incident.summary }}
              </span>
            </div>

            <div
              class="flex items-center gap-4 font-mono text-[13px] text-muted-foreground tabular-nums"
            >
              <span>
                {{ formatShanghaiClock(incident.startedAt) }}–{{
                  incident.resolvedAt ? formatShanghaiClock(incident.resolvedAt) : ""
                }}
              </span>
              <span>{{ formatDuration(incident.durationSeconds) }}</span>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>
