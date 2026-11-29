import { describe, expect, it } from "vitest";
import { MAX_FAVORITES, parseFavorites, toggleFavorite } from "@/lib/favorites";
import { freeShippingProgress } from "@/lib/shipping";

describe("favorites", () => {
  it("parses defensively", () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites("{")).toEqual([]);
    expect(parseFavorites('{"a":1}')).toEqual([]);
    expect(parseFavorites('["a","a",1,"","b"]')).toEqual(["a", "b"]);
  });
  it("toggles and keeps the newest first", () => {
    expect(toggleFavorite(["a"], "b")).toEqual(["b", "a"]);
    expect(toggleFavorite(["b", "a"], "b")).toEqual(["a"]);
  });
  it("caps the list", () => {
    const many = Array.from({ length: MAX_FAVORITES }, (_, i) => `s${i}`);
    expect(toggleFavorite(many, "new")).toHaveLength(MAX_FAVORITES);
  });
});

describe("free shipping", () => {
  it("needs 3 units", () => {
    expect(freeShippingProgress(0)).toEqual({ qualifies: false, remaining: 3, ratio: 0 });
    expect(freeShippingProgress(2).remaining).toBe(1);
    expect(freeShippingProgress(3).qualifies).toBe(true);
    expect(freeShippingProgress(9).ratio).toBe(1);
  });
  it("ignores garbage", () => expect(freeShippingProgress(NaN).remaining).toBe(3));
});
