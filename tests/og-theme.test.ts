import { describe, it, expect } from "vitest";
import {
  encodeThemeSnapshot,
  decodeThemeSnapshot,
  buildOgThemePalette,
  buildDynamicFaviconSvg,
  resolveThemeSnapshotFromConfig,
} from "@/lib/og-theme";
import { buildOgImageUrl } from "@/lib/seo";

describe("dynamic OG theme snapshot & favicon helpers", () => {
  it("encodes and decodes compact theme snapshots accurately", () => {
    const snap = {
      primary: "#059669",
      hover: "#047857",
      bg: "#06110E",
      surface: "#0B1B16",
    };
    const token = encodeThemeSnapshot(snap);
    expect(token).toBe("059669-047857-06110E-0B1B16");

    const decoded = decodeThemeSnapshot(token);
    expect(decoded).toEqual(snap);

    expect(decodeThemeSnapshot("invalid")).toBeNull();
    expect(decodeThemeSnapshot("ZZZ-000-111")).toBeNull();
  });

  it("builds a full palette and dynamic favicon SVG in the exact theme color", () => {
    const palette = buildOgThemePalette(
      {
        primary: "#7C3AED",
        hover: "#6D28D9",
        bg: "#0C0816",
        surface: "#140E24",
      },
      "snapshot",
      true
    );
    expect(palette.primary).toBe("#7C3AED");
    expect(palette.bg).toBe("#0C0816");
    expect(palette.isSnapshotLocked).toBe(true);
    expect(palette.rgb).toEqual([124, 58, 237]);

    const svg = buildDynamicFaviconSvg(palette.primary);
    expect(svg).toContain('fill="#7C3AED"');
  });

  it("respects custom theme color overrides over preset colors", () => {
    const { snapshot } = resolveThemeSnapshotFromConfig({
      activeThemeId: "ocean-blue",
      autoRotateDaily: false,
      customColors: {
        primary: "#E11D48",
        pageBgDark: "#12060B",
      },
    });
    expect(snapshot.primary).toBe("#E11D48");
    expect(snapshot.bg).toBe("#12060B");
  });

  it("passes locked tc theme snapshot into buildOgImageUrl", () => {
    const url = buildOgImageUrl({
      title: "Creator Profile",
      path: "/bio/test",
      tc: "059669-047857-06110E-0B1B16",
    });
    expect(url).toContain("tc=059669-047857-06110E-0B1B16");
  });
});
