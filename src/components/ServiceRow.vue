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
  <article class="group py-6">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-4">
      <div class="flex min-w-0 items-center gap-3">
        <span
          class="h-2 w-2 shrink-0 rounded-full"
          :class="dotClass(service.status)"
          aria-hidden="true"
        />
        <h3 class="truncate text-[16px] font-medium text-foreground">
          {{ service.name }}
        </h3>

        <div
          class="flex items-center gap-1 transition-opacity duration-150"
          :class="
            expanded
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100'
          "
        >
          <a
            v-if="service.publicUrl"
            :href="service.publicUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
            :aria-label="`访问 ${service.name}`"
            :title="service.publicUrl"
          >
            <IconBox :icon="ArrowUpRight" />
          </a>

          <button
            type="button"
            class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] px-2 text-[14px] text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
            :aria-expanded="expanded"
            @click="expanded = !expanded"
          >
            <span>端点</span>
            <span class="transition-transform duration-150" :class="expanded ? 'rotate-180' : ''">
              <IconBox :icon="ChevronDown" />
            </span>
          </button>
        </div>
      </div>

      <div class="flex items-center gap-4 text-[14px] tabular-nums">
        <span v-if="service.latencyMs !== null" class="font-mono text-muted-foreground">
          {{ formatLatency(service.latencyMs) }}
        </span>
        <span class="font-mono font-medium text-foreground">
          {{ formatUptime(service.uptime30d) }}
        </span>
        <span class="font-medium" :class="labelTextClass(service.status)">
          {{ statusLabel(service.status) }}
        </span>
      </div>
    </div>

    <UptimeStrip :days="service.days" />

    <div v-if="expanded" class="mt-4 space-y-3 border-t border-border pt-4">
      <div
        v-for="endpoint in service.endpoints"
        :key="endpoint.id"
        class="flex flex-wrap items-center justify-between gap-4 text-[14px]"
      >
        <div class="flex min-w-0 items-center gap-3">
          <span
            class="h-2 w-2 shrink-0 rounded-full"
            :class="dotClass(endpoint.status)"
            aria-hidden="true"
          />
          <span class="font-mono text-foreground">{{ endpoint.label }}</span>

          <template v-if="endpoint.details">
            <span
              v-for="(val, key) in endpoint.details"
              :key="key"
              class="font-mono text-muted-foreground"
            >
              {{ key }}:{{ val }}
            </span>
          </template>
        </div>

        <div class="flex items-center gap-4 font-mono text-muted-foreground tabular-nums">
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
