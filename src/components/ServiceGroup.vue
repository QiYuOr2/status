<script setup lang="ts">
import type { ServiceSnapshot } from "@shared/types";

import ServiceRow from "./ServiceRow.vue";

defineProps<{
  title: string;
  services: ServiceSnapshot[];
}>();
</script>

<template>
  <section :aria-label="title">
    <div class="mb-4 flex items-center justify-between gap-4">
      <h2 class="text-[18px] font-semibold tracking-[-0.015em] text-foreground">
        {{ title }}
      </h2>
      <span class="font-mono text-[14px] text-muted-foreground tabular-nums">
        {{ services.length }} 项
      </span>
    </div>

    <div class="divide-y divide-border border-t border-border">
      <ServiceRow v-for="service in services" :key="service.id" :service="service" />
    </div>
  </section>
</template>
