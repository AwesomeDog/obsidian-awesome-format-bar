import { describe, expect, it } from "vitest";
import {
  DRAG_THRESHOLD,
  isDrag,
  sameBounds,
  snapBounds,
  snapZone,
  windowPosition,
  type Bounds,
} from "../src/toolbar/snap";

const SCREEN: Bounds = { x: 0, y: 0, width: 1600, height: 900 };
const AREA: Bounds = { x: 0, y: 25, width: 1600, height: 850 };

describe("isDrag", () => {
  it("waits until the pointer leaves the threshold", () => {
    expect(isDrag(DRAG_THRESHOLD, 0)).toBe(false);
    expect(isDrag(DRAG_THRESHOLD + 1, 0)).toBe(true);
    expect(isDrag(0, -(DRAG_THRESHOLD + 1))).toBe(true);
  });
});

describe("snapZone", () => {
  it("splits the left and right edges into halves", () => {
    expect(snapZone(0, 400, SCREEN)).toBe("left");
    expect(snapZone(1599, 400, SCREEN)).toBe("right");
  });

  it("uses a quarter near a corner", () => {
    expect(snapZone(0, 0, SCREEN)).toBe("top-left");
    expect(snapZone(1599, 899, SCREEN)).toBe("bottom-right");
    expect(snapZone(0, 64, SCREEN)).toBe("top-left");
    expect(snapZone(0, 65, SCREEN)).toBe("left");
  });

  it("maximizes at the top edge and stays put elsewhere", () => {
    expect(snapZone(800, 0, SCREEN)).toBe("maximize");
    expect(snapZone(800, 400, SCREEN)).toBeNull();
    expect(snapZone(2000, 400, SCREEN)).toBeNull();
  });
});

describe("snapBounds", () => {
  it("uses the work area, not the whole screen", () => {
    expect(snapBounds("left", AREA)).toEqual({
      x: 0,
      y: 25,
      width: 800,
      height: 850,
    });
    expect(snapBounds("right", AREA)).toEqual({
      x: 800,
      y: 25,
      width: 800,
      height: 850,
    });
  });

  it("splits a quarter on both halves", () => {
    expect(snapBounds("top-right", AREA)).toEqual({
      x: 800,
      y: 25,
      width: 800,
      height: 425,
    });
    expect(snapBounds("bottom-left", AREA)).toEqual({
      x: 0,
      y: 450,
      width: 800,
      height: 425,
    });
  });

  it("leaves the full work area to the maximize command", () => {
    expect(snapBounds("maximize", AREA)).toBeNull();
    expect(snapBounds(null, AREA)).toBeNull();
  });
});

describe("windowPosition", () => {
  it("follows the pointer delta for a normal window", () => {
    expect(
      windowPosition({ x: 100, y: 60, screenX: 300, screenY: 80 }, 360, 130),
    ).toEqual({ x: 160, y: 110 });
  });

  it("keeps the pointer at the same spot after a restore", () => {
    expect(
      windowPosition(
        { ratio: 0.5, width: 1000, y: 60, screenX: 300, screenY: 80 },
        800,
        130,
      ),
    ).toEqual({ x: 300, y: 110 });
  });
});

describe("sameBounds", () => {
  it("allows a small rounding difference", () => {
    expect(sameBounds(SCREEN, { ...SCREEN, width: 1602 })).toBe(true);
    expect(sameBounds(SCREEN, { ...SCREEN, width: 1603 })).toBe(false);
    expect(sameBounds(null, SCREEN)).toBe(false);
  });
});
