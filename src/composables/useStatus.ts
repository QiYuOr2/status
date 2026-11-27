import { onMounted, onUnmounted, ref } from "vue";

import type { StatusSnapshot } from "@shared/types";

const REFRESH_INTERVAL_MS = 60_000;

async function fetchJson(url: string): Promise<StatusSnapshot | null> {
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json()) as StatusSnapshot;
    if (data && data.version === 1 && Array.isArray(data.services)) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

export function useStatus() {
  const snapshot = ref<StatusSnapshot | null>(null);
  const loading = ref(true);
  const refreshing = ref(false);
  const error = ref<string | null>(null);
  const nowMs = ref(Date.now());

  let pollTimer: number | null = null;
  let tickTimer: number | null = null;

  async function load(manual = false): Promise<void> {
    if (manual) {
      refreshing.value = true;
    } else if (!snapshot.value) {
      loading.value = true;
    }

    const data = (await fetchJson("/api/status")) ?? (await fetchJson("/data/status.json"));

    if (data) {
      snapshot.value = data;
      error.value = null;
    } else if (!snapshot.value) {
      error.value = "无法加载服务状态快照";
    }

    loading.value = false;
    refreshing.value = false;
    nowMs.value = Date.now();
  }

  onMounted(() => {
    void load(false);
    pollTimer = window.setInterval(() => {
      void load(false);
    }, REFRESH_INTERVAL_MS);
    tickTimer = window.setInterval(() => {
      nowMs.value = Date.now();
    }, 30_000);
  });

  onUnmounted(() => {
    if (pollTimer !== null) window.clearInterval(pollTimer);
    if (tickTimer !== null) window.clearInterval(tickTimer);
  });

  return {
    snapshot,
    loading,
    refreshing,
    error,
    nowMs,
    refresh: () => load(true),
  };
}
