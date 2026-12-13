import { describe, expect, it } from "vitest";
import { createUpdaterManifest } from "../scripts/create-updater-manifest.mjs";

describe("createUpdaterManifest", () => {
  it("creates signed download entries for Windows and Linux", () => {
    const manifest = createUpdaterManifest("v1.2.3", "GJessurun/KronoJ", {
      windows: "windows-signature",
      linux: "linux-signature",
    });

    expect(manifest.version).toBe("1.2.3");
    expect(manifest.platforms["windows-x86_64"]).toEqual({
      signature: "windows-signature",
      url: "https://github.com/GJessurun/KronoJ/releases/download/v1.2.3/KronoJ-v1.2.3-windows-x64-webview-download-setup.exe",
    });
    expect(manifest.platforms["linux-x86_64"]).toEqual({
      signature: "linux-signature",
      url: "https://github.com/GJessurun/KronoJ/releases/download/v1.2.3/KronoJ-v1.2.3-linux-x64.AppImage",
    });
  });

  it("rejects releases without a supported-platform signature", () => {
    expect(() =>
      createUpdaterManifest("v1.2.3", "GJessurun/KronoJ", {
        windows: "windows-signature",
        linux: "",
      })
    ).toThrow("Missing signature");
  });
});
