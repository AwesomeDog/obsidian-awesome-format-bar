import { describe, expect, it } from "vitest";
import { fitRibbon } from "../src/toolbar/fit";

describe("fitRibbon", () => {
  it("keeps every group when they fit", () => {
    expect(fitRibbon([100, 100, 100], [40, 40, 40], 300)).toEqual({
      collapsed: [],
      hidden: [],
    });
  });

  it("folds groups from the right until they fit", () => {
    expect(fitRibbon([100, 100, 100], [40, 40, 40], 240)).toEqual({
      collapsed: [2],
      hidden: [],
    });
  });

  it("hides groups from the right after every fold", () => {
    expect(fitRibbon([100, 100, 100], [40, 40, 40], 90, 34)).toEqual({
      collapsed: [2, 1, 0],
      hidden: [1, 2],
    });
  });

  it("counts gaps and the More button", () => {
    expect(fitRibbon([100, 100], [40, 40], 200, 34, 8)).toEqual({
      collapsed: [1],
      hidden: [],
    });
    expect(fitRibbon([100, 100], [40, 40], 80, 34, 8)).toEqual({
      collapsed: [1, 0],
      hidden: [1],
    });
  });

  it("skips folds that save nothing and handles empty bars", () => {
    expect(fitRibbon([100], [100], 50, 34)).toEqual({
      collapsed: [],
      hidden: [0],
    });
    expect(fitRibbon([], [], 0)).toEqual({ collapsed: [], hidden: [] });
  });
});
