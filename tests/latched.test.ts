import type { App } from "obsidian";
import { describe, expect, it } from "vitest";
import {
  latchedCommands,
  readToggleSnapshot,
  type ToggleSnapshot,
} from "../src/commands/registered";

const OFF: ToggleSnapshot = {
  source: false,
  preview: false,
  pinned: false,
  leftSidebar: false,
  rightSidebar: false,
  lineNumbers: false,
  readableLineLength: false,
  spellcheck: false,
};

const ON = Object.fromEntries(
  Object.keys(OFF).map((key) => [key, true]),
) as unknown as ToggleSnapshot;

function appWith(
  config: Record<string, unknown>,
  state: Record<string, unknown>,
): App {
  return {
    vault: { getConfig: (key: string): unknown => config[key] },
    workspace: {
      leftSplit: { collapsed: true },
      rightSplit: { collapsed: false },
      getMostRecentLeaf: () => ({
        getViewState: () => ({ state, pinned: true }),
      }),
    },
  } as unknown as App;
}

describe("latchedCommands", () => {
  it("lights nothing when every mode is off", () => {
    expect([...latchedCommands(OFF)]).toEqual([]);
  });

  it("maps a mode to its own command id", () => {
    expect([...latchedCommands({ ...OFF, source: true })]).toEqual([
      "editor:toggle-source",
    ]);
    expect([...latchedCommands({ ...OFF, leftSidebar: true })]).toEqual([
      "app:toggle-left-sidebar",
    ]);
    expect([...latchedCommands({ ...OFF, lineNumbers: true })]).toEqual([
      "editor:toggle-line-numbers",
    ]);
  });

  it("lights every mode at once", () => {
    expect(latchedCommands(ON).size).toBe(8);
  });
});

describe("readToggleSnapshot", () => {
  it("reads the view state, splits and app config", () => {
    const snapshot = readToggleSnapshot(
      appWith(
        { showLineNumber: true, readableLineLength: false },
        { source: true },
      ),
      undefined,
    );
    expect(snapshot).toEqual({
      source: true,
      preview: false,
      pinned: true,
      leftSidebar: false,
      rightSidebar: true,
      lineNumbers: true,
      readableLineLength: false,
      spellcheck: true,
    });
  });

  it("uses the defaults when getConfig is absent or throws", () => {
    const broken = {
      vault: {
        getConfig: (): unknown => {
          throw new Error("unavailable");
        },
      },
      workspace: {
        leftSplit: { collapsed: false },
        rightSplit: { collapsed: false },
        getMostRecentLeaf: () => null,
      },
    } as unknown as App;
    expect(readToggleSnapshot(broken, undefined)).toMatchObject({
      lineNumbers: false,
      readableLineLength: true,
      spellcheck: true,
      pinned: false,
    });
  });
});
