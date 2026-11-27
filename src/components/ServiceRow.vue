<script setup lang="ts">
import { ref } from "vue";
import { ArrowUpRight, ChevronDown } from "reicon-vue";

import type { ServiceSnapshot, ServiceStatus } from "@shared/types";
import { formatLatency, formatUptime, statusLabel } from "@/utils/format";

import IconBox from "./IconBox.vue";
import UptimeStrip from "./UptimeStrip.vue";

defineProps<{
  service: ServiceSnapshot;
}>();

const expanded = ref(false);

function dotClass(status: ServiceStatus): string {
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

function badgeClass(status: ServiceStatus): string {
  switch (status) {
    case "operational":
      return "bg-status-ok-bg text-status-ok-text";
    case "degraded":
      return "bg-status-degraded-bg text-status-degraded-text";
    case "down":
      return "bg-status-down-bg text-status-down-text";
    case "nodata":
      return "bg-status-nodata-bg text-muted-foreground";
  }
}

function labelTextClass(status: ServiceStatus): string {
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
  <article
    class="group rounded-[8px] border border-border bg-card px-5 py-5 shadow-[var(--card-shadow)] transition-colors duration-150 hover:border-border-strong sm:px-6"
  >
    <div class="mb-4 flex items-center justify-between gap-3">
      <div class="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          class="h-2 w-2 shrink-0 rounded-full"
          :class="dotClass(service.status)"
          aria-hidden="true"
        />
        <h3 class="truncate text-[16px] font-medium text-foreground">
          {{ service.name }}
        </h3>

        <div
          class="flex shrink-0 items-center gap-0.5 transition-opacity duration-150"
          :class="
            expanded
              ? 'opacity-100'
              : 'opacity-45 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-70'
          "
        >
          <a
            v-if="service.publicUrl"
            :href="service.publicUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
            :aria-label="`访问 ${service.name}`"
            :title="service.publicUrl"
          >
            <IconBox :icon="ArrowUpRight" />
          </a>

          <button
            type="button"
            class="inline-flex h-7 w-7 cursor-pointer items-center justify-center gap-0.5 rounded-[6px] text-[13px] transition-colors sm:w-auto sm:px-2"
            :class="
              expanded
                ? 'bg-surface text-foreground'
                : 'text-muted-foreground hover:bg-surface-hover hover:text-foreground'
            "
            :aria-expanded="expanded"
            :aria-label="expanded ? '收起端点详情' : '展开端点详情'"
            @click="expanded = !expanded"
          >
            <span class="hidden sm:inline">端点</span>
            <span class="transition-transform duration-150" :class="expanded ? 'rotate-180' : ''">
              <IconBox :icon="ChevronDown" />
            </span>
          </button>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2.5 text-[14px] tabular-nums sm:gap-4">
        <span
          v-if="service.latencyMs !== null"
          class="hidden font-mono text-[13px] text-muted-foreground sm:inline"
        >
          {{ formatLatency(service.latencyMs) }}
        </span>
        <span class="font-mono text-[14px] font-medium text-foreground">
          {{ formatUptime(service.uptime30d) }}
        </span>
        <span
          class="inline-flex items-center rounded-[5px] px-2 py-0.5 text-[12px] font-medium"
          :class="badgeClass(service.status)"
        >
          {{ statusLabel(service.status) }}
        </span>
      </div>
    </div>

    <UptimeStrip :days="service.days" />

    <div v-if="expanded" class="mt-4 space-y-1 border-t border-border pt-3.5">
      <div
        v-for="endpoint in service.endpoints"
        :key="endpoint.id"
        class="-mx-2 flex flex-wrap items-center justify-between gap-3 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors hover:bg-surface"
      >
        <div class="flex min-w-0 flex-wrap items-center gap-2.5">
          <span
            class="h-1.5 w-1.5 shrink-0 rounded-full"
            :class="dotClass(endpoint.status)"
            aria-hidden="true"
          />
          <span class="font-mono font-medium text-foreground">{{ endpoint.label }}</span>

          <template v-if="endpoint.details">
            <span
              v-for="(val, key) in endpoint.details"
              :key="key"
              class="rounded-[4px] px-1.5 py-0.5 font-mono text-[12px]"
              :class="
                val.toLowerCase() === 'ok'
                  ? 'bg-surface text-muted-foreground'
                  : val.toLowerCase() === 'degraded'
                    ? badgeClass('degraded')
                    : badgeClass('down')
              "
            >
              {{ key }}:{{ val }}
            </span>
          </template>
        </div>

        <div class="flex items-center gap-3 font-mono text-muted-foreground tabular-nums sm:gap-4">
          <span v-if="endpoint.error" class="font-sans text-muted-foreground">
            {{ endpoint.error }}
          </span>
          <span v-if="endpoint.httpStatus !== null">HTTP {{ endpoint.httpStatus }}</span>
          <span v-if="endpoint.latencyMs !== null">{{ formatLatency(endpoint.latencyMs) }}</span>
          <span class="font-sans font-medium" :class="labelTextClass(endpoint.status)">
            {{ statusLabel(endpoint.status) }}
          </span>
        </div>
      </div>
    </div>
  </article>
</template>
