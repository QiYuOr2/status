import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { StatusSnapshot } from "../shared/types.ts";

const DEFAULT_DATA_URL = "https://raw.githubusercontent.com/QiYuOr2/status/data/status.json";

async function loadSnapshot(): Promise<StatusSnapshot | null> {
  const dataUrl = process.env.STATUS_DATA_URL?.trim() || DEFAULT_DATA_URL;

  try {
    const response = await fetch(dataUrl, {
      headers: {
        accept: "application/json",
        "user-agent": "status.qiyuor2.me/1.0",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const parsed = (await response.json()) as StatusSnapshot;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.services)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to bundled snapshot when remote data branch is not initialized yet.
  }

  try {
    const localPath = resolve(process.cwd(), "public/data/status.json");
    const raw = await readFile(localPath, "utf8");
    return JSON.parse(raw) as StatusSnapshot;
  } catch {
    return null;
  }
}

export async function GET(): Promise<Response> {
  const snapshot = await loadSnapshot();

  if (!snapshot) {
    return new Response(JSON.stringify({ error: "Status snapshot unavailable" }), {
      status: 503,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  return new Response(JSON.stringify(snapshot), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}
