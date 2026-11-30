import { getLiveSnapshot } from "@/actions/public/live";
import { getPlatform, getStats } from "@/actions/public/stats";
import { fetchLive, fetchPlatform, fetchStats, type PlatformStats } from "@/lib/api/public-data";
import type { LiveSnapshot } from "@/types/live";
import type { PlatformResponse } from "@/types/platform";

jest.mock("@/lib/api/public-data");

describe("getLiveSnapshot", () => {
  it("returns the cached snapshot", async () => {
    const snap = { sample: false, updatedAt: 1, committedToday: 0, investorsToday: 0, series: [], events: [] } as LiveSnapshot;
    jest.mocked(fetchLive).mockResolvedValue(snap);
    await expect(getLiveSnapshot()).resolves.toEqual({ ok: true, data: snap });
  });

  it("returns null data when no API is connected, so the panel can simulate", async () => {
    jest.mocked(fetchLive).mockResolvedValue(null);
    await expect(getLiveSnapshot()).resolves.toEqual({ ok: true, data: null });
  });

  it("turns a failed read into a network error instead of throwing", async () => {
    jest.mocked(fetchLive).mockRejectedValue(new Error("API down"));
    await expect(getLiveSnapshot()).resolves.toMatchObject({ ok: false, error: { code: "network_error" } });
  });
});

describe("getStats and getPlatform", () => {
  it("return the cached reads", async () => {
    const stats = { sample: true } as PlatformStats;
    const platform = { sample: true } as PlatformResponse & { sample: boolean };
    jest.mocked(fetchStats).mockResolvedValue(stats);
    jest.mocked(fetchPlatform).mockResolvedValue(platform);
    await expect(getStats()).resolves.toBe(stats);
    await expect(getPlatform()).resolves.toBe(platform);
  });
});
