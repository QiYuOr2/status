import type { MonitorConfig } from "./types.ts";

/**
 * 声明式服务监控清单。
 *
 * 隐私约定：
 * - 公开站点直接填写 `url` 与 `publicUrl`；
 * - 私有或自托管服务（NanaBot / Boku Sync / Boku Rei Bridge）仅配置 `urlEnv`，
 *   实际地址放在 GitHub Actions Repository Secrets 中，探测结果绝不回写原始 URL 或 IP。
 */
export const MONITORS: MonitorConfig[] = [
  {
    id: "nanabot-site",
    name: "NanaBot",
    group: "NanaBot",
    endpoints: [
      {
        id: "status",
        label: "/api/status",
        urlEnv: "NANABOT_SITE_URL",
        path: "/api/status",
        checkType: "service-status",
        timeoutMs: 8000,
        degradedMs: 4000,
        primary: true,
      },
      {
        id: "health",
        label: "/api/health",
        urlEnv: "NANABOT_SITE_URL",
        path: "/api/health",
        checkType: "json-ok",
        degradedMs: 2500,
      },
    ],
  },
  {
    id: "boku-sync",
    name: "Boku Sync Server",
    group: "Boku",
    endpoints: [
      {
        id: "status",
        label: "/status",
        urlEnv: "BOKU_SYNC_URL",
        path: "/status",
        checkType: "service-status",
        timeoutMs: 15_000,
        degradedMs: 8000,
        primary: true,
      },
      {
        id: "healthz",
        label: "/healthz",
        urlEnv: "BOKU_SYNC_URL",
        path: "/healthz",
        checkType: "json-ok",
        degradedMs: 2500,
      },
    ],
  },
  {
    id: "boku-rei-bridge",
    name: "Boku Rei Bridge",
    group: "Boku",
    endpoints: [
      {
        id: "status",
        label: "/status",
        urlEnv: "BOKU_REI_BRIDGE_URL",
        path: "/status",
        checkType: "service-status",
        degradedMs: 2500,
        primary: true,
      },
      {
        id: "health",
        label: "/health",
        urlEnv: "BOKU_REI_BRIDGE_URL",
        path: "/health",
        checkType: "json-ok",
        degradedMs: 2500,
      },
    ],
  },
  {
    id: "qiyuor2-home",
    name: "qiyuor2.me",
    group: "Sites",
    publicUrl: "https://qiyuor2.me",
    endpoints: [
      {
        id: "https",
        label: "HTTPS",
        url: "https://qiyuor2.me",
        checkType: "http",
        degradedMs: 3000,
        primary: true,
      },
    ],
  },
  {
    id: "qiyuor2-blog",
    name: "blog.qiyuor2.me",
    group: "Sites",
    publicUrl: "https://blog.qiyuor2.me",
    endpoints: [
      {
        id: "https",
        label: "HTTPS",
        url: "https://blog.qiyuor2.me",
        checkType: "http",
        degradedMs: 3000,
        primary: true,
      },
    ],
  },
  {
    id: "qiyuor2-tabi",
    name: "tabi.qiyuor2.me",
    group: "Sites",
    publicUrl: "https://tabi.qiyuor2.me",
    endpoints: [
      {
        id: "https",
        label: "HTTPS",
        url: "https://tabi.qiyuor2.me",
        checkType: "http",
        degradedMs: 3000,
        primary: true,
      },
    ],
  },
];

export const PROBE_INTERVAL_MINUTES = 5;
export const HISTORY_DAYS = 30;
export const INCIDENT_RETENTION_DAYS = 30;
