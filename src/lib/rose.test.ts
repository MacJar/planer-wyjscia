import { describe, expect, it } from "vitest";
import { pointAt, sectorPath, sectorSpan } from "./rose";

describe("compass rose", () => {
  it.each([
    [0, { x: 0, y: -100 }],
    [90, { x: 100, y: 0 }],
    [180, { x: 0, y: 100 }],
    [270, { x: -100, y: 0 }],
  ])("%s° points the right way", (deg, point) => {
    expect(pointAt(deg, 100)).toEqual(point);
  });

  it("measures sectors clockwise, also across north", () => {
    expect(sectorSpan([190, 300])).toBe(110);
    expect(sectorSpan([310, 70])).toBe(120);
  });

  it("draws a sector over 180° with the large arc", () => {
    expect(sectorPath([0, 90], 100)).toBe("M0 0 L0 -100 A100 100 0 0 1 100 0 Z");
    expect(sectorPath([90, 0], 100)).toContain("A100 100 0 1 1");
  });
});
