import type { ServiceStatus } from "@shared/types";

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

export function statusLabel(status: ServiceStatus): string {
  switch (status) {
    case "operational":
      return "正常";
    case "degraded":
      return "降级";
    case "down":
      return "中断";
    case "nodata":
      return "无数据";
  }
}

export function overallStatusTitle(status: ServiceStatus): string {
  switch (status) {
    case "operational":
      return "全部服务运行正常";
    case "degraded":
      return "部分服务响应降级";
    case "down":
      return "检测到服务中断";
    case "nodata":
      return "等待探测数据";
  }
}

export function formatUptime(value: number | null): string {
  if (value === null) return "—";
  if (value === 100) return "100%";
  if (value === 0) return "0%";
  return `${value.toFixed(2)}%`;
}

export function formatLatency(ms: number | null): string {
  if (ms === null) return "—";
  return `${ms} ms`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, seconds)} 秒`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  if (hours < 24) {
    return remMinutes > 0 ? `${hours} 小时 ${remMinutes} 分钟` : `${hours} 小时`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days} 天 ${remHours} 小时` : `${days} 天`;
}

export function formatRelativeTime(iso: string | null, nowMs = Date.now()): string {
  if (!iso) return "—";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "—";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 45) return "刚刚";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} 小时前`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} 天前`;
}

export function formatShanghaiClock(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "—";
  const shifted = new Date(ts + SHANGHAI_OFFSET_MS);
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatDayLabel(dateStr: string, todayStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const formatted = `${y}年${m}月${d}日`;
  if (dateStr === todayStr) return `${formatted} · 今天`;

  const dayMs = Date.UTC(y, m - 1, d);
  const [ty, tm, td] = todayStr.split("-").map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.round((todayMs - dayMs) / 86_400_000);
  if (diffDays === 1) return `${formatted} · 昨天`;
  return formatted;
}

export function formatDateHeading(iso: string, todayStr: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const shifted = new Date(ts + SHANGHAI_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  const dateStr = `${y}-${m}-${d}`;
  if (dateStr === todayStr) return "今天";

  const dayMs = Date.UTC(y, Number(m) - 1, Number(d));
  const [ty, tm, td] = todayStr.split("-").map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.round((todayMs - dayMs) / 86_400_000);
  if (diffDays === 1) return "昨天";
  return `${Number(m)}月${Number(d)}日`;
}
