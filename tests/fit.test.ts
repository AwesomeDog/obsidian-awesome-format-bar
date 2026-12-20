import { describe, expect, it } from "vitest";
import { fitRibbon, fitTabs } from "../src/toolbar/fit";

const WIDTHS = [
  [100, 60, 40, 30],
  [100, 60, 40, 30],
  [100, 60, 40, 30],
];

describe("fitRibbon", () => {
  it("keeps every group at its full level when they fit", () => {
    expect(fitRibbon(WIDTHS, 300)).toEqual({
      levels: [0, 0, 0],
      hidden: [],
    });
  });

  it("takes one level from the rightmost groups first, across all groups", () => {
    expect(fitRibbon(WIDTHS, 200)).toEqual({
      levels: [1, 1, 1],
      hidden: [],
    });
  });

  it("moves to the next level only after the current one is exhausted", () => {
    expect(fitRibbon(WIDTHS, 140)).toEqual({
      levels: [1, 2, 2],
      hidden: [],
    });
    expect(fitRibbon(WIDTHS, 100)).toEqual({
      levels: [2, 3, 3],
      hidden: [],
    });
  });

  it("folds a group into one drop-down at the last level", () => {
    expect(fitRibbon(WIDTHS, 110)).toEqual({
      levels: [2, 2, 3],
      hidden: [],
    });
    expect(fitRibbon(WIDTHS, 90)).toEqual({
      levels: [3, 3, 3],
      hidden: [],
    });
  });

  it("hides groups from the right after every level, counting the More button", () => {
    expect(fitRibbon(WIDTHS, 40, 34)).toEqual({
      levels: [3, 3, 3],
      hidden: [0, 1, 2],
    });
    expect(fitRibbon(WIDTHS, 70, 34)).toEqual({
      levels: [3, 3, 3],
      hidden: [1, 2],
    });
  });

  it("counts gaps between the groups that remain", () => {
    expect(fitRibbon(WIDTHS, 200, 0, 8)).toEqual({
      levels: [1, 1, 1],
      hidden: [],
    });
    expect(fitRibbon(WIDTHS.slice(0, 2), 120, 0, 8)).toEqual({
      levels: [1, 2],
      hidden: [],
    });
  });

  it("skips levels that save no width and handles empty bars", () => {
    expect(fitRibbon([[100, 100, 100, 30]], 60)).toEqual({
      levels: [3],
      hidden: [],
    });
    expect(fitRibbon([], 0)).toEqual({ levels: [], hidden: [] });
  });

  it("shrinks a first group before the others", () => {
    expect(fitRibbon(WIDTHS, 260, 0, 0, ["first", "normal", "normal"])).toEqual(
      { levels: [1, 0, 0], hidden: [] },
    );
  });

  it("skips a priority step that saves no width", () => {
    expect(
      fitRibbon(
        [
          [100, 100, 100, 30],
          [100, 60, 40, 30],
        ],
        170,
        0,
        0,
        ["first", "normal"],
      ),
    ).toEqual({ levels: [0, 1], hidden: [] });
  });

  it("hides a first group before the rightmost one", () => {
    expect(fitRibbon(WIDTHS, 70, 34, 0, ["first", "normal", "normal"])).toEqual(
      { levels: [3, 3, 3], hidden: [0, 2] },
    );
  });
});

describe("fitTabs", () => {
  it("keeps every tab when they fit", () => {
    expect(fitTabs([60, 60, 60], 200, 0, 26)).toEqual({
      visible: [0, 1, 2],
      overflow: [],
    });
  });

  it("overflows from the right and counts the drop-down button", () => {
    expect(fitTabs([60, 60, 60], 150, 0, 26)).toEqual({
      visible: [0, 1],
      overflow: [2],
    });
  });

  it("keeps the active tab visible", () => {
    expect(fitTabs([60, 60, 60], 150, 2, 26)).toEqual({
      visible: [0, 2],
      overflow: [1],
    });
  });

  it("handles an empty tab row", () => {
    expect(fitTabs([], 0, -1, 26)).toEqual({ visible: [], overflow: [] });
  });
});
