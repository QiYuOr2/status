<script setup lang="ts">
import type { Component } from "vue";

defineProps<{
  icon: Component;
  spin?: boolean;
}>();
</script>

<template>
  <span class="inline-flex h-6 w-6 shrink-0 items-center justify-center" aria-hidden="true">
    <component
      :is="icon"
      :size="18"
      :stroke-width="1.5"
      weight="Outline"
      :class="spin ? 'animate-spin' : ''"
    />
  </span>
</template>
