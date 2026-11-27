import { describe, expect, it } from "vite-plus/test";

import {
  buildNextSnapshot,
  evaluateEndpointResponse,
  resolveEndpointUrl,
} from "../../probe/engine.ts";
import type { EndpointConfig, EndpointSample, MonitorConfig } from "../../shared/types.ts";

describe("probe engine", () => {
  it("resolves env URLs and joins paths without duplicating", () => {
    const endpoint: EndpointConfig = {
      id: "status",
      label: "/status",
      urlEnv: "BOKU_SYNC_URL",
      path: "/status",
      checkType: "service-status",
    };

    expect(resolveEndpointUrl(endpoint, { BOKU_SYNC_URL: "https://sync.example.com/" })).toBe(
      "https://sync.example.com/status",
    );
    expect(resolveEndpointUrl(endpoint, { BOKU_SYNC_URL: "https://sync.example.com/status" })).toBe(
      "https://sync.example.com/status",
    );
    expect(resolveEndpointUrl(endpoint, {})).toBeNull();
  });

  it("evaluates unified service-status responses across NanaBot, Boku Sync, and Rei Bridge", () => {
    const endpoint: EndpointConfig = {
      id: "status",
      label: "/status",
      urlEnv: "BOKU_SYNC_URL",
      path: "/status",
      checkType: "service-status",
    };

    const okSample = evaluateEndpointResponse(
      endpoint,
      {
        ok: true,
        httpStatus: 200,
        latencyMs: 140,
        bodyText: JSON.stringify({
          status: "ok",
          uptimeSeconds: 3600,
          checks: { database: "ok", schemaVersion: 3, schemaLatest: 3, storage: "ok", auth: "ok" },
        }),
      },
      "2026-11-27T10:00:00.000Z",
    );
    expect(okSample.status).toBe("operational");
    expect(okSample.details).toEqual({ database: "ok", storage: "ok", auth: "ok" });

    const degradedSample = evaluateEndpointResponse(
      endpoint,
      {
        ok: false,
        httpStatus: 503,
        latencyMs: 310,
        bodyText: JSON.stringify({
          status: "degraded",
          uptimeSeconds: 3600,
          checks: { bot: "ok", channels: "degraded", storage: "ok" },
        }),
      },
      "2026-11-27T10:05:00.000Z",
    );
    expect(degradedSample.status).toBe("degraded");
    expect(degradedSample.details).toEqual({ bot: "ok", channels: "degraded", storage: "ok" });
    expect(degradedSample.error).toContain("channels: degraded");
  });

  it("evaluates json-ok endpoints such as NanaBot /api/health", () => {
    const endpoint: EndpointConfig = {
      id: "health",
      label: "/api/health",
      urlEnv: "NANABOT_SITE_URL",
      path: "/api/health",
      checkType: "json-ok",
    };

    const okSample = evaluateEndpointResponse(
      endpoint,
      { ok: true, httpStatus: 200, latencyMs: 88, bodyText: '{"ok":true}' },
      "2026-11-27T10:00:00.000Z",
    );
    expect(okSample.status).toBe("operational");

    const badSample = evaluateEndpointResponse(
      endpoint,
      { ok: true, httpStatus: 200, latencyMs: 88, bodyText: '{"ok":false}' },
      "2026-11-27T10:00:00.000Z",
    );
    expect(badSample.status).toBe("degraded");
  });

  it("tracks 30-day rollups and automatically opens and resolves incidents", () => {
    const monitors: MonitorConfig[] = [
      {
        id: "nanabot-site",
        name: "NanaBot 控制台",
        group: "NanaBot",
        endpoints: [
          {
            id: "health",
            label: "/api/health",
            urlEnv: "NANABOT_SITE_URL",
            path: "/api/health",
            checkType: "json-ok",
            primary: true,
          },
        ],
      },
    ];

    const t1 = new Date("2026-11-27T10:00:00.000Z");
    const downMap = new Map<string, EndpointSample[]>([
      [
        "nanabot-site",
        [
          {
            id: "health",
            label: "/api/health",
            status: "down",
            httpStatus: 502,
            latencyMs: 510,
            checkedAt: t1.toISOString(),
            error: "HTTP 502",
          },
        ],
      ],
    ]);

    const snap1 = buildNextSnapshot(null, monitors, downMap, t1);
    expect(snap1.overallStatus).toBe("down");
    expect(snap1.services[0].days).toHaveLength(30);
    expect(snap1.services[0].uptime30d).toBe(0);
    expect(snap1.incidents).toHaveLength(1);
    expect(snap1.incidents[0].resolvedAt).toBeNull();
    expect(snap1.incidents[0].summary).toBe("HTTP 502");

    const t2 = new Date("2026-11-27T10:10:00.000Z");
    const okMap = new Map<string, EndpointSample[]>([
      [
        "nanabot-site",
        [
          {
            id: "health",
            label: "/api/health",
            status: "operational",
            httpStatus: 200,
            latencyMs: 120,
            checkedAt: t2.toISOString(),
          },
        ],
      ],
    ]);

    const snap2 = buildNextSnapshot(snap1, monitors, okMap, t2);
    expect(snap2.overallStatus).toBe("operational");
    expect(snap2.services[0].uptime30d).toBe(50);
    expect(snap2.incidents).toHaveLength(1);
    expect(snap2.incidents[0].resolvedAt).toBe(t2.toISOString());
    expect(snap2.incidents[0].durationSeconds).toBe(600);
  });
});
