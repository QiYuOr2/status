import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { performance } from "node:perf_hooks";

import { MONITORS } from "../shared/monitors.config.ts";
import type { EndpointConfig, EndpointSample, StatusSnapshot } from "../shared/types.ts";
import {
  buildNextSnapshot,
  evaluateEndpointResponse,
  resolveEndpointUrl,
  type RawHttpResult,
} from "./engine.ts";

const DEFAULT_OUTPUT_PATH = resolve(process.cwd(), "public/data/status.json");

function sanitizeError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === "AbortError" || err.name === "TimeoutError") {
      return "请求超时";
    }
    const causeCode = (err.cause as { code?: string } | undefined)?.code;
    if (causeCode) {
      return `网络异常 (${causeCode})`;
    }
    return "连接失败";
  }
  return "连接失败";
}

async function probeEndpoint(endpoint: EndpointConfig): Promise<EndpointSample> {
  const checkedAt = new Date().toISOString();
  const resolvedUrl = resolveEndpointUrl(endpoint, process.env);

  if (!resolvedUrl) {
    return {
      id: endpoint.id,
      label: endpoint.label,
      status: "nodata",
      httpStatus: null,
      latencyMs: null,
      checkedAt: null,
      error: endpoint.urlEnv ? `未配置 ${endpoint.urlEnv}` : "未配置探测地址",
    };
  }

  const timeoutMs = endpoint.timeoutMs ?? 10_000;
  const started = performance.now();

  let raw: RawHttpResult;
  try {
    const response = await fetch(resolvedUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "user-agent": "status.qiyuor2.me-probe/1.0",
        accept: "application/json, text/html;q=0.9, */*;q=0.8",
      },
    });
    const latencyMs = Math.round(performance.now() - started);
    const bodyText = endpoint.checkType === "http" ? "" : await response.text();
    raw = {
      ok: response.ok,
      httpStatus: response.status,
      latencyMs,
      bodyText,
    };
  } catch (err) {
    raw = {
      ok: false,
      httpStatus: null,
      latencyMs: null,
      bodyText: "",
      networkError: sanitizeError(err),
    };
  }

  return evaluateEndpointResponse(endpoint, raw, checkedAt);
}

async function readPreviousSnapshot(filePath: string): Promise<StatusSnapshot | null> {
  try {
    const content = await readFile(filePath, "utf8");
    const parsed = JSON.parse(content) as StatusSnapshot;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.services)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function main(): Promise<void> {
  const outArgIndex = process.argv.indexOf("--out");
  const outputPath =
    outArgIndex >= 0 && process.argv[outArgIndex + 1]
      ? resolve(process.cwd(), process.argv[outArgIndex + 1])
      : DEFAULT_OUTPUT_PATH;

  const previous = await readPreviousSnapshot(outputPath);
  const now = new Date();

  const samplesByMonitorId = new Map<string, EndpointSample[]>();

  await Promise.all(
    MONITORS.map(async (monitor) => {
      const results = await Promise.all(monitor.endpoints.map((ep) => probeEndpoint(ep)));
      samplesByMonitorId.set(monitor.id, results);
    }),
  );

  const snapshot = buildNextSnapshot(previous, MONITORS, samplesByMonitorId, now);

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

  const summary = snapshot.services
    .map((s) => `${s.id}=${s.status}${s.latencyMs !== null ? `(${s.latencyMs}ms)` : ""}`)
    .join(", ");
  console.log(`[probe] ${snapshot.generatedAt} overall=${snapshot.overallStatus} | ${summary}`);
}

await main();
