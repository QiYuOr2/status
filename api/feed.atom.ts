import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { IncidentRecord, StatusSnapshot } from "../shared/types.ts";

const DEFAULT_DATA_URL = "https://raw.githubusercontent.com/QiYuOr2/status/data/status.json";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function renderEntry(incident: IncidentRecord): string {
  const stateLabel =
    incident.resolvedAt !== null
      ? "已恢复"
      : incident.severity === "down"
        ? "服务中断"
        : "服务降级";
  const title = `[${stateLabel}] ${incident.serviceName}`;
  const updated = incident.resolvedAt ?? incident.startedAt;
  const summary = `${incident.group} · ${incident.summary}`;

  return [
    "  <entry>",
    `    <id>urn:status.qiyuor2.me:incident:${escapeXml(incident.id)}</id>`,
    `    <title>${escapeXml(title)}</title>`,
    `    <updated>${escapeXml(updated)}</updated>`,
    `    <published>${escapeXml(incident.startedAt)}</published>`,
    `    <link href="https://status.qiyuor2.me/#incident-${escapeXml(incident.id)}" />`,
    `    <summary>${escapeXml(summary)}</summary>`,
    "  </entry>",
  ].join("\n");
}

async function loadSnapshot(): Promise<StatusSnapshot | null> {
  const dataUrl = process.env.STATUS_DATA_URL?.trim() || DEFAULT_DATA_URL;
  try {
    const response = await fetch(dataUrl, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      return (await response.json()) as StatusSnapshot;
    }
  } catch {
    // Fallback below
  }

  try {
    const raw = await readFile(resolve(process.cwd(), "public/data/status.json"), "utf8");
    return JSON.parse(raw) as StatusSnapshot;
  } catch {
    return null;
  }
}

export async function GET(): Promise<Response> {
  const snapshot = await loadSnapshot();
  const updated = snapshot?.generatedAt ?? new Date().toISOString();
  const entries = (snapshot?.incidents ?? []).slice(0, 30).map(renderEntry).join("\n");

  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    "  <id>https://status.qiyuor2.me/api/feed.atom</id>",
    "  <title>status.qiyuor2.me</title>",
    `  <updated>${escapeXml(updated)}</updated>`,
    '  <link href="https://status.qiyuor2.me/" />',
    '  <link href="https://status.qiyuor2.me/api/feed.atom" rel="self" type="application/atom+xml" />',
    entries,
    "</feed>",
    "",
  ].join("\n");

  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "application/atom+xml; charset=utf-8",
      "cache-control": "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
}
