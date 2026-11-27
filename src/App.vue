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
  <div class="mx-auto min-h-screen max-w-[800px] px-6 py-12 sm:py-16">
    <SiteHeader
      :generated-at="snapshot?.generatedAt ?? null"
      :now-ms="nowMs"
      :refreshing="refreshing"
      :theme="theme"
      @refresh="refresh"
      @toggle-theme="toggleTheme"
    />

    <main class="mt-12 space-y-12">
      <div v-if="loading" class="space-y-8" aria-busy="true" aria-label="加载中">
        <div class="h-20 rounded-[16px] bg-surface" />
        <div class="h-32 rounded-[12px] bg-surface" />
        <div class="h-32 rounded-[12px] bg-surface" />
      </div>

      <section
        v-else-if="error || !snapshot"
        class="flex items-center justify-between gap-4 rounded-[16px] border border-border bg-surface px-8 py-6"
      >
        <span class="text-[16px] text-foreground">{{ error ?? "状态数据暂不可用" }}</span>
        <button
          type="button"
          class="h-8 cursor-pointer rounded-[8px] border border-border px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-surface-hover"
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

    <SiteFooter class="mt-16" :interval-minutes="snapshot?.intervalMinutes ?? 5" />
  </div>
</template>
