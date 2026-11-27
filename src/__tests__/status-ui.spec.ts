import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vite-plus/test";

import type { DailyBucket, ServiceSnapshot } from "@shared/types";
import GlobalStatusBanner from "@/components/GlobalStatusBanner.vue";
import ServiceRow from "@/components/ServiceRow.vue";
import UptimeStrip from "@/components/UptimeStrip.vue";

function makeDays(): DailyBucket[] {
  return Array.from({ length: 30 }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    return {
      date: `2026-11-${day}`,
      status: index === 29 ? "operational" : "nodata",
      checks: index === 29 ? 12 : 0,
      okChecks: index === 29 ? 12 : 0,
      degradedChecks: 0,
      downChecks: 0,
      avgLatencyMs: index === 29 ? 145 : null,
      uptimePercent: index === 29 ? 100 : null,
    };
  });
}

function makeService(): ServiceSnapshot {
  return {
    id: "boku-sync",
    name: "Boku Sync Server",
    group: "Boku",
    status: "operational",
    uptime30d: 100,
    latencyMs: 145,
    checkedAt: "2026-11-27T11:00:00.000Z",
    endpoints: [
      {
        id: "status",
        label: "/status",
        status: "operational",
        httpStatus: 200,
        latencyMs: 145,
        checkedAt: "2026-11-27T11:00:00.000Z",
        details: { database: "ok", storage: "ok" },
      },
      {
        id: "healthz",
        label: "/healthz",
        status: "operational",
        httpStatus: 200,
        latencyMs: 92,
        checkedAt: "2026-11-27T11:00:00.000Z",
      },
    ],
    days: makeDays(),
  };
}

describe("status page components", () => {
  it("renders GlobalStatusBanner with counts and uptime", () => {
    const service = makeService();
    const wrapper = mount(GlobalStatusBanner, {
      props: {
        overallStatus: "operational",
        services: [service],
      },
    });

    expect(wrapper.text()).toContain("全部服务运行正常");
    expect(wrapper.text()).toContain("1/1 正常");
    expect(wrapper.text()).toContain("100%");
  });

  it("expands endpoint details and displays Boku dependency statuses", async () => {
    const wrapper = mount(ServiceRow, {
      props: { service: makeService() },
    });

    expect(wrapper.text()).not.toContain("database:ok");
    const toggleBtn = wrapper.findAll("button").find((btn) => btn.text().includes("端点"));
    expect(toggleBtn).toBeDefined();
    await toggleBtn!.trigger("click");

    expect(wrapper.text()).toContain("/status");
    expect(wrapper.text()).toContain("database:ok");
    expect(wrapper.text()).toContain("storage:ok");
    expect(wrapper.text()).toContain("HTTP 200");
  });

  it("shows daily tooltip when hovering an UptimeStrip bar", async () => {
    const wrapper = mount(UptimeStrip, {
      props: { days: makeDays() },
    });

    const bars = wrapper.findAll('button[role="listitem"]');
    expect(bars).toHaveLength(30);

    await bars[29].trigger("mouseenter");
    expect(wrapper.text()).toContain("12 次 · 0 失败");
    expect(wrapper.text()).toContain("145 ms");
  });
});
