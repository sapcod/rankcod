import { describe, it, expect } from "vitest";
import { DAILY_ROTATION_ORDER, getThemePresetById, getTodayRotatedThemeId } from "@/config/themes";
import { resolveThemeSnapshotFromConfig } from "@/lib/og-theme";

describe("Global Color Theme & Daily Rotation", () => {
  it("rotates cleanly across all 7 days Mon-Sun", () => {
    const seen = new Set<string>();
    // 2026-12-28 is Monday .. 2027-01-03 is Sunday
    for (let offset = 0; offset < 7; offset += 1) {
      const date = new Date(Date.UTC(2026, 11, 28 + offset, 12, 0, 0));
      const id = getTodayRotatedThemeId(date);
      expect(id).toBe(DAILY_ROTATION_ORDER[offset]);
      seen.add(id);
    }
    expect(seen.size).toBe(7);
  });

  it("ignores stale customColors when Daily Auto-Rotation is ON", () => {
    const todayPreset = getThemePresetById(getTodayRotatedThemeId());
    const resolved = resolveThemeSnapshotFromConfig({
      activeThemeId: "ruby-red",
      autoRotateDaily: true,
      customColors: { primary: "#000000", hover: "#111111" },
    });
    expect(resolved.themeId).toBe(todayPreset.id);
    expect(resolved.snapshot.primary).toBe(todayPreset.primary);
    expect(resolved.snapshot.hover).toBe(todayPreset.hover);
  });

  it("applies customColors when Daily Auto-Rotation is OFF", () => {
    const resolved = resolveThemeSnapshotFromConfig({
      activeThemeId: "ocean-blue",
      autoRotateDaily: false,
      customColors: { primary: "#FF00AA", hover: "#CC0088" },
    });
    expect(resolved.themeId).toBe("ocean-blue");
    expect(resolved.snapshot.primary).toBe("#FF00AA");
    expect(resolved.snapshot.hover).toBe("#CC0088");
  });
});
