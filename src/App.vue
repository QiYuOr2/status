<script setup lang="ts">
import { computed } from "vue";

import type { ServiceSnapshot } from "@shared/types";
import ActiveIncidents from "@/components/ActiveIncidents.vue";
import GlobalStatusBanner from "@/components/GlobalStatusBanner.vue";
import IncidentTimeline from "@/components/IncidentTimeline.vue";
import ServiceGroup from "@/components/ServiceGroup.vue";
import SiteFooter from "@/components/SiteFooter.vue";
import SiteHeader from "@/components/SiteHeader.vue";
import { useStatus } from "@/composables/useStatus";
import { useTheme } from "@/composables/useTheme";

const { snapshot, loading, refreshing, error, nowMs, refresh } = useStatus();
const { theme, toggleTheme } = useTheme();

const groupedServices = computed(() => {
  if (!snapshot.value) return [];
  const groups: Array<{ name: string; services: ServiceSnapshot[] }> = [];
  const byName = new Map<string, ServiceSnapshot[]>();

  for (const service of snapshot.value.services) {
    const existing = byName.get(service.group);
    if (existing) {
      existing.push(service);
    } else {
      const list = [service];
      byName.set(service.group, list);
      groups.push({ name: service.group, services: list });
    }
  }

  return groups;
});

const activeIncidents = computed(() =>
  (snapshot.value?.incidents ?? []).filter((item) => item.resolvedAt === null),
);

const todayStr = computed(() => {
  const firstService = snapshot.value?.services[0];
  return firstService?.days[firstService.days.length - 1]?.date ?? "";
});
</script>

<template>
  <div class="mx-auto min-h-screen max-w-[820px] px-5 py-10 sm:px-6 sm:py-14">
    <SiteHeader
      :generated-at="snapshot?.generatedAt ?? null"
      :now-ms="nowMs"
      :refreshing="refreshing"
      :theme="theme"
      @refresh="refresh"
      @toggle-theme="toggleTheme"
    />

    <main class="mt-10 space-y-10">
      <div v-if="loading" class="space-y-4" aria-busy="true" aria-label="加载中">
        <div class="h-18 animate-pulse rounded-[8px] border border-border bg-card" />
        <div class="h-28 animate-pulse rounded-[8px] border border-border bg-card" />
        <div class="h-28 animate-pulse rounded-[8px] border border-border bg-card" />
      </div>

      <section
        v-else-if="error || !snapshot"
        class="flex items-center justify-between gap-4 rounded-[8px] border border-border bg-card px-5 py-5 shadow-[var(--card-shadow)] sm:px-6"
      >
        <span class="text-[15px] text-foreground">{{ error ?? "状态数据暂不可用" }}</span>
        <button
          type="button"
          class="h-8 cursor-pointer rounded-[6px] border border-border bg-background px-3.5 text-[14px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-hover"
          @click="refresh"
        >
          重试
        </button>
      </section>

      <template v-else>
        <GlobalStatusBanner
          :overall-status="snapshot.overallStatus"
          :services="snapshot.services"
        />

        <ActiveIncidents :incidents="activeIncidents" :now-ms="nowMs" />

        <ServiceGroup
          v-for="group in groupedServices"
          :key="group.name"
          :title="group.name"
          :services="group.services"
        />

        <IncidentTimeline :incidents="snapshot.incidents" :today-str="todayStr" />
      </template>
    </main>

    <SiteFooter class="mt-14" :interval-minutes="snapshot?.intervalMinutes ?? 5" />
  </div>
</template>
