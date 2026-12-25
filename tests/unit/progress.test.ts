import { describe, expect, it } from "vitest";
import { advance, canAdvance, percent, withStatus } from "@/lib/progress";

describe("advance", () => {
  it("adds one and resumes a paused work", () => {
    expect(advance({ progress: 3, total: 12, status: "ON_HOLD" })).toEqual({ progress: 4, status: "IN_PROGRESS" });
  });
  it("completes a work on its last episode", () => {
    expect(advance({ progress: 11, total: 12, status: "IN_PROGRESS" })).toEqual({ progress: 12, status: "COMPLETED" });
  });
  it("never goes past the total", () => {
    const item = { progress: 12, total: 12, status: "COMPLETED" as const };
    expect(canAdvance(item)).toBe(false);
    expect(advance(item).progress).toBe(12);
  });
  it("keeps counting an ongoing series", () => {
    expect(advance({ progress: 900, total: null, status: "IN_PROGRESS" })).toEqual({ progress: 901, status: "IN_PROGRESS" });
  });
});

it("fills progress when a work is marked completed", () => {
  expect(withStatus({ progress: 2, total: 10, status: "PLANNED" }, "COMPLETED")).toEqual({ progress: 10, status: "COMPLETED" });
  expect(withStatus({ progress: 2, total: null, status: "PLANNED" }, "COMPLETED")).toEqual({ progress: 2, status: "COMPLETED" });
});

it("has no percentage for an ongoing series", () => {
  expect(percent({ progress: 5, total: null, status: "IN_PROGRESS" })).toBeNull();
  expect(percent({ progress: 5, total: 20, status: "IN_PROGRESS" })).toBe(25);
});
