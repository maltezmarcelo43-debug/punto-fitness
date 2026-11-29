import { describe, expect, it } from "vitest";
import { resolveTheme } from "@/lib/theme";

describe("theme", () => {
  it("defaults to dark without a choice or system light preference", () =>
    expect(resolveTheme(null, false)).toBe("dark"));
  it("follows system light preference when nothing stored", () =>
    expect(resolveTheme(null, true)).toBe("light"));
  it("stored choice wins over the system", () => expect(resolveTheme("dark", true)).toBe("dark"));
  it("ignores garbage stored values", () => expect(resolveTheme("blue", false)).toBe("dark"));
});


import { readPreference } from "@/lib/theme";
describe("theme preference", () => {
  it("explicit choices are kept", () => expect(readPreference("light")).toBe("light"));
  it("no stored choice means device settings", () => expect(readPreference(null)).toBe("system"));
  it("system resolves from the device", () =>
    expect(resolveTheme(readPreference(null) === "system" ? null : "x", true)).toBe("light"));
});
