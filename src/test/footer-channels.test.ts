import { describe, expect, it } from "vitest";
import { channelHref } from "@/lib/channels";

describe("Footer contact eligibility", () => {
  it("accepts the configured official Instagram destination", () => {
    expect(channelHref({ key: "instagram", enabled: true, value: "https://www.instagram.com/puntofitness_nicaragua/" }))
      .toBe("https://www.instagram.com/puntofitness_nicaragua/");
  });
  it("accepts the configured official email destination", () => {
    expect(channelHref({ key: "email", enabled: true, value: "puntofitnessnic.sales@gmail.com" }))
      .toBe("mailto:puntofitnessnic.sales@gmail.com");
  });
  it("excludes disabled contacts even with a valid destination", () => {
    expect(channelHref({ key: "instagram", enabled: false, value: "https://www.instagram.com/puntofitness_nicaragua/" })).toBeNull();
  });
  it("excludes unconfigured WhatsApp", () => {
    expect(channelHref({ key: "whatsapp", enabled: true, value: "" })).toBeNull();
  });
  it("excludes social links outside the approved destination host", () => {
    expect(channelHref({ key: "facebook", enabled: true, value: "https://facebook.com.example.org/puntofitness" })).toBeNull();
  });
});