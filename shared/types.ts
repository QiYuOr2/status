export type ServiceStatus = "operational" | "degraded" | "down" | "nodata";

export type MonitorCheckType = "http" | "json-ok" | "boku-sync-status";

export interface EndpointConfig {
  id: string;
  label: string;
  /** Public absolute URL (only use for public services). */
  url?: string;
  /** Environment variable holding base URL or full endpoint URL (keeps private hosts out of git). */
  urlEnv?: string;
  /** Optional path joined onto urlEnv when urlEnv is a base URL. */
  path?: string;
  checkType: MonitorCheckType;
  timeoutMs?: number;
  degradedMs?: number;
  primary?: boolean;
}

export interface MonitorConfig {
  id: string;
  name: string;
  group: string;
  /** Optional public URL shown as an external link in the UI. Never set for private hosts. */
  publicUrl?: string;
  endpoints: EndpointConfig[];
}

export interface EndpointSample {
  id: string;
  label: string;
  status: ServiceStatus;
  httpStatus: number | null;
  latencyMs: number | null;
  checkedAt: string | null;
  error?: string;
  details?: Record<string, string>;
}

export interface DailyBucket {
  date: string;
  status: ServiceStatus;
  checks: number;
  okChecks: number;
  degradedChecks: number;
  downChecks: number;
  avgLatencyMs: number | null;
  uptimePercent: number | null;
}

export interface ServiceSnapshot {
  id: string;
  name: string;
  group: string;
  publicUrl?: string;
  status: ServiceStatus;
  uptime30d: number | null;
  latencyMs: number | null;
  checkedAt: string | null;
  endpoints: EndpointSample[];
  days: DailyBucket[];
}

export interface IncidentRecord {
  id: string;
  serviceId: string;
  serviceName: string;
  group: string;
  severity: "degraded" | "down";
  startedAt: string;
  resolvedAt: string | null;
  durationSeconds: number;
  failedChecks: number;
  summary: string;
}

export interface StatusSnapshot {
  version: 1;
  generatedAt: string;
  intervalMinutes: number;
  overallStatus: ServiceStatus;
  services: ServiceSnapshot[];
  incidents: IncidentRecord[];
}
