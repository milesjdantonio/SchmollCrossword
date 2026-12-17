import { describe, expect, it } from "vitest";
import { fleckCount } from "./layer-api";

describe("flecks in Lite motion", () => {
  it("keeps every fleck in full motion", () => expect(fleckCount(24, false)).toBe(24));
  it("throws half as many in Lite, rounded up", () => {
    expect(fleckCount(24, true)).toBe(12);
    expect(fleckCount(7, true)).toBe(4);
  });
  it("never throws none from a burst that had some", () => expect(fleckCount(1, true)).toBe(1));
});
