import {
  HISTORY_DAYS,
  INCIDENT_RETENTION_DAYS,
  PROBE_INTERVAL_MINUTES,
} from "../shared/monitors.config.ts";
import type {
  DailyBucket,
  EndpointConfig,
  EndpointSample,
  IncidentRecord,
  MonitorConfig,
  ServiceSnapshot,
  ServiceStatus,
  StatusSnapshot,
} from "../shared/types.ts";

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

export function formatShanghaiDate(date: Date): string {
  const shifted = new Date(date.getTime() + SHANGHAI_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildDateWindow(now: Date, days = HISTORY_DAYS): string[] {
  const result: string[] = [];
  const baseMs = now.getTime();
  for (let i = days - 1; i >= 0; i -= 1) {
    result.push(formatShanghaiDate(new Date(baseMs - i * 86_400_000)));
  }
  return result;
}

export function emptyDailyBucket(date: string): DailyBucket {
  return {
    date,
    status: "nodata",
    checks: 0,
    okChecks: 0,
    degradedChecks: 0,
    downChecks: 0,
    avgLatencyMs: null,
    uptimePercent: null,
  };
}

export function resolveEndpointUrl(
  endpoint: EndpointConfig,
  env: Record<string, string | undefined>,
): string | null {
  const raw = endpoint.urlEnv ? env[endpoint.urlEnv]?.trim() : endpoint.url?.trim();
  if (!raw) {
    return null;
  }

  if (!endpoint.path) {
    return raw;
  }

  try {
    const parsed = new URL(raw);
    const basePath = parsed.pathname.replace(/\/+$/, "");
    const suffix = endpoint.path.startsWith("/") ? endpoint.path : `/${endpoint.path}`;
    // Avoid duplicating path if the secret already includes the endpoint path
    if (basePath.endsWith(suffix)) {
      return parsed.toString();
    }
    parsed.pathname = `${basePath}${suffix}`;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface RawHttpResult {
  ok: boolean;
  httpStatus: number | null;
  latencyMs: number | null;
  bodyText: string;
  networkError?: string;
}

export function evaluateEndpointResponse(
  endpoint: EndpointConfig,
  result: RawHttpResult,
  checkedAt: string,
): EndpointSample {
  const degradedMs = endpoint.degradedMs ?? 2500;

  if (result.networkError || result.httpStatus === null) {
    return {
      id: endpoint.id,
      label: endpoint.label,
      status: "down",
      httpStatus: null,
      latencyMs: result.latencyMs,
      checkedAt,
      error: result.networkError ?? "连接失败",
    };
  }

  if (endpoint.checkType === "boku-sync-status") {
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(result.bodyText) as Record<string, unknown>;
    } catch {
      parsed = null;
    }

    const details: Record<string, string> = {};
    if (parsed) {
      if (typeof parsed.database === "string") details.database = parsed.database;
      else if (parsed.database && typeof parsed.database === "object") {
        const dbStatus = (parsed.database as Record<string, unknown>).status;
        if (typeof dbStatus === "string") details.database = dbStatus;
      }
      if (typeof parsed.storage === "string") details.storage = parsed.storage;
      else if (parsed.storage && typeof parsed.storage === "object") {
        const stStatus = (parsed.storage as Record<string, unknown>).status;
        if (typeof stStatus === "string") details.storage = stStatus;
      }
    }

    const reportedStatus = typeof parsed?.status === "string" ? parsed.status.toLowerCase() : null;
    if (result.httpStatus === 503 || reportedStatus === "degraded") {
      const degradedParts = Object.entries(details)
        .filter(([, value]) => value.toLowerCase() !== "ok")
        .map(([key, value]) => `${key}: ${value}`);
      return {
        id: endpoint.id,
        label: endpoint.label,
        status: "degraded",
        httpStatus: result.httpStatus,
        latencyMs: result.latencyMs,
        checkedAt,
        error: degradedParts.length > 0 ? degradedParts.join(" · ") : `HTTP ${result.httpStatus}`,
        details: Object.keys(details).length > 0 ? details : undefined,
      };
    }

    if (result.httpStatus >= 200 && result.httpStatus < 300) {
      const slow = result.latencyMs !== null && result.latencyMs > degradedMs;
      return {
        id: endpoint.id,
        label: endpoint.label,
        status: slow ? "degraded" : "operational",
        httpStatus: result.httpStatus,
        latencyMs: result.latencyMs,
        checkedAt,
        error: slow ? `响应较慢 (${result.latencyMs} ms)` : undefined,
        details: Object.keys(details).length > 0 ? details : undefined,
      };
    }

    return {
      id: endpoint.id,
      label: endpoint.label,
      status: "down",
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
      checkedAt,
      error: `HTTP ${result.httpStatus}`,
      details: Object.keys(details).length > 0 ? details : undefined,
    };
  }

  if (endpoint.checkType === "json-ok") {
    if (result.httpStatus < 200 || result.httpStatus >= 300) {
      return {
        id: endpoint.id,
        label: endpoint.label,
        status: "down",
        httpStatus: result.httpStatus,
        latencyMs: result.latencyMs,
        checkedAt,
        error: `HTTP ${result.httpStatus}`,
      };
    }
    try {
      const parsed = JSON.parse(result.bodyText) as { ok?: unknown };
      if (parsed?.ok !== true) {
        return {
          id: endpoint.id,
          label: endpoint.label,
          status: "degraded",
          httpStatus: result.httpStatus,
          latencyMs: result.latencyMs,
          checkedAt,
          error: "健康检查返回 ok=false",
        };
      }
    } catch {
      return {
        id: endpoint.id,
        label: endpoint.label,
        status: "degraded",
        httpStatus: result.httpStatus,
        latencyMs: result.latencyMs,
        checkedAt,
        error: "响应 JSON 无效",
      };
    }

    const slow = result.latencyMs !== null && result.latencyMs > degradedMs;
    return {
      id: endpoint.id,
      label: endpoint.label,
      status: slow ? "degraded" : "operational",
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
      checkedAt,
      error: slow ? `响应较慢 (${result.latencyMs} ms)` : undefined,
    };
  }

  // Standard HTTP check
  if (result.httpStatus >= 200 && result.httpStatus < 400) {
    const slow = result.latencyMs !== null && result.latencyMs > degradedMs;
    return {
      id: endpoint.id,
      label: endpoint.label,
      status: slow ? "degraded" : "operational",
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
      checkedAt,
      error: slow ? `响应较慢 (${result.latencyMs} ms)` : undefined,
    };
  }

  return {
    id: endpoint.id,
    label: endpoint.label,
    status: "down",
    httpStatus: result.httpStatus,
    latencyMs: result.latencyMs,
    checkedAt,
    error: `HTTP ${result.httpStatus}`,
  };
}

export function deriveServiceStatus(
  monitor: MonitorConfig,
  samples: EndpointSample[],
): { status: ServiceStatus; latencyMs: number | null; summary: string } {
  const configured = samples.filter((s) => s.status !== "nodata");
  if (configured.length === 0) {
    return { status: "nodata", latencyMs: null, summary: "" };
  }

  const primaryIds = new Set(monitor.endpoints.filter((e) => e.primary).map((e) => e.id));
  const primarySamples = configured.filter((s) => primaryIds.has(s.id));
  const authoritative = primarySamples.length > 0 ? primarySamples : configured;

  const downSample = authoritative.find((s) => s.status === "down");
  const secondaryDown = configured.find((s) => s.status === "down");
  const degradedSample = configured.find((s) => s.status === "degraded");

  const latencies = authoritative
    .map((s) => s.latencyMs)
    .filter((v): v is number => typeof v === "number");
  const latencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((sum, n) => sum + n, 0) / latencies.length)
      : null;

  if (downSample) {
    return {
      status: "down",
      latencyMs,
      summary: downSample.error ?? `${downSample.label} 异常`,
    };
  }

  if (secondaryDown) {
    return {
      status: "degraded",
      latencyMs,
      summary: `${secondaryDown.label} ${secondaryDown.error ?? "异常"}`,
    };
  }

  if (degradedSample) {
    return {
      status: "degraded",
      latencyMs,
      summary: degradedSample.error ?? `${degradedSample.label} 降级`,
    };
  }

  return { status: "operational", latencyMs, summary: "" };
}

export function computeDailyStatus(bucket: DailyBucket): ServiceStatus {
  if (bucket.checks === 0) return "nodata";
  const downRatio = bucket.downChecks / bucket.checks;
  const degradedRatio = bucket.degradedChecks / bucket.checks;
  if (downRatio >= 0.05 || bucket.downChecks >= 3) return "down";
  if (bucket.downChecks > 0 || degradedRatio >= 0.05 || bucket.degradedChecks >= 2) {
    return "degraded";
  }
  return "operational";
}

export function computeUptimePercent(checks: number, downChecks: number): number | null {
  if (checks <= 0) return null;
  const raw = ((checks - downChecks) / checks) * 100;
  return Math.round(raw * 100) / 100;
}

export function mergeServiceDailyBuckets(
  previousDays: DailyBucket[] | undefined,
  dateWindow: string[],
  todayDate: string,
  currentStatus: ServiceStatus,
  latencyMs: number | null,
): DailyBucket[] {
  const map = new Map<string, DailyBucket>();
  for (const item of previousDays ?? []) {
    map.set(item.date, { ...item });
  }

  return dateWindow.map((date) => {
    const existing = map.get(date) ?? emptyDailyBucket(date);
    if (date !== todayDate || currentStatus === "nodata") {
      return existing;
    }

    const nextChecks = existing.checks + 1;
    const nextOk = existing.okChecks + (currentStatus === "operational" ? 1 : 0);
    const nextDegraded = existing.degradedChecks + (currentStatus === "degraded" ? 1 : 0);
    const nextDown = existing.downChecks + (currentStatus === "down" ? 1 : 0);

    let nextAvgLatency = existing.avgLatencyMs;
    if (latencyMs !== null) {
      if (existing.avgLatencyMs === null || existing.checks === 0) {
        nextAvgLatency = latencyMs;
      } else {
        nextAvgLatency = Math.round(
          (existing.avgLatencyMs * existing.checks + latencyMs) / nextChecks,
        );
      }
    }

    const updated: DailyBucket = {
      date,
      status: "operational",
      checks: nextChecks,
      okChecks: nextOk,
      degradedChecks: nextDegraded,
      downChecks: nextDown,
      avgLatencyMs: nextAvgLatency,
      uptimePercent: computeUptimePercent(nextChecks, nextDown),
    };
    updated.status = computeDailyStatus(updated);
    return updated;
  });
}

export function computeOverallStatus(services: ServiceSnapshot[]): ServiceStatus {
  const active = services.filter((s) => s.status !== "nodata");
  if (active.length === 0) return "nodata";
  if (active.some((s) => s.status === "down")) return "down";
  if (active.some((s) => s.status === "degraded")) return "degraded";
  return "operational";
}

export function updateIncidents(
  previousIncidents: IncidentRecord[] | undefined,
  serviceResults: Array<{
    monitor: MonitorConfig;
    status: ServiceStatus;
    summary: string;
  }>,
  now: Date,
): IncidentRecord[] {
  const nowIso = now.toISOString();
  const cutoffMs = now.getTime() - INCIDENT_RETENTION_DAYS * 86_400_000;
  const incidents = (previousIncidents ?? []).map((item) => ({ ...item }));

  for (const { monitor, status, summary } of serviceResults) {
    if (status === "nodata") continue;

    const openIdx = incidents.findIndex(
      (inc) => inc.serviceId === monitor.id && inc.resolvedAt === null,
    );

    if (status === "down" || status === "degraded") {
      if (openIdx >= 0) {
        const current = incidents[openIdx];
        current.failedChecks += 1;
        current.durationSeconds = Math.max(
          0,
          Math.round((now.getTime() - Date.parse(current.startedAt)) / 1000),
        );
        // Escalate severity if service moves from degraded -> down
        if (status === "down") {
          current.severity = "down";
        }
        if (summary) {
          current.summary = summary;
        }
      } else {
        incidents.unshift({
          id: `${monitor.id}-${now.getTime()}`,
          serviceId: monitor.id,
          serviceName: monitor.name,
          group: monitor.group,
          severity: status,
          startedAt: nowIso,
          resolvedAt: null,
          durationSeconds: 0,
          failedChecks: 1,
          summary: summary || (status === "down" ? "服务不可用" : "响应降级"),
        });
      }
    } else if (status === "operational" && openIdx >= 0) {
      const current = incidents[openIdx];
      current.resolvedAt = nowIso;
      current.durationSeconds = Math.max(
        0,
        Math.round((now.getTime() - Date.parse(current.startedAt)) / 1000),
      );
    }
  }

  return incidents
    .filter((inc) => inc.resolvedAt === null || Date.parse(inc.startedAt) >= cutoffMs)
    .sort((a, b) => {
      if (a.resolvedAt === null && b.resolvedAt !== null) return -1;
      if (a.resolvedAt !== null && b.resolvedAt === null) return 1;
      return Date.parse(b.startedAt) - Date.parse(a.startedAt);
    });
}

export function buildNextSnapshot(
  previous: StatusSnapshot | null,
  monitors: MonitorConfig[],
  samplesByMonitorId: Map<string, EndpointSample[]>,
  now: Date,
): StatusSnapshot {
  const dateWindow = buildDateWindow(now, HISTORY_DAYS);
  const todayDate = dateWindow[dateWindow.length - 1];
  const prevServiceMap = new Map((previous?.services ?? []).map((s) => [s.id, s]));

  const incidentInputs: Array<{
    monitor: MonitorConfig;
    status: ServiceStatus;
    summary: string;
  }> = [];

  const services: ServiceSnapshot[] = monitors.map((monitor) => {
    const samples = samplesByMonitorId.get(monitor.id) ?? [];
    const derived = deriveServiceStatus(monitor, samples);
    const prevService = prevServiceMap.get(monitor.id);
    const days = mergeServiceDailyBuckets(
      prevService?.days,
      dateWindow,
      todayDate,
      derived.status,
      derived.latencyMs,
    );

    const totalChecks = days.reduce((sum, d) => sum + d.checks, 0);
    const totalDown = days.reduce((sum, d) => sum + d.downChecks, 0);
    const uptime30d = computeUptimePercent(totalChecks, totalDown);

    incidentInputs.push({
      monitor,
      status: derived.status,
      summary: derived.summary,
    });

    const latestCheckedAt =
      samples.find((s) => s.checkedAt !== null)?.checkedAt ?? prevService?.checkedAt ?? null;

    return {
      id: monitor.id,
      name: monitor.name,
      group: monitor.group,
      ...(monitor.publicUrl ? { publicUrl: monitor.publicUrl } : {}),
      status: derived.status,
      uptime30d,
      latencyMs: derived.latencyMs,
      checkedAt: latestCheckedAt,
      endpoints: samples,
      days,
    };
  });

  const incidents = updateIncidents(previous?.incidents, incidentInputs, now);

  return {
    version: 1,
    generatedAt: now.toISOString(),
    intervalMinutes: PROBE_INTERVAL_MINUTES,
    overallStatus: computeOverallStatus(services),
    services,
    incidents,
  };
}
