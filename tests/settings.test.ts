import { describe, expect, it } from "vitest";
import {
  commandById,
  COMMANDS,
  DROPDOWN_ITEMS,
} from "../src/model/command-table";
import {
  BUILT_IN_COMMAND_TABS,
  COMPACT_ORDER,
  RIBBON_LARGE_COMMANDS,
  ribbonRowOrder,
  RIBBON_TABS,
  type RibbonGroup,
} from "../src/model/layout";
import {
  DEFAULT_PIN_ICON,
  movePinnedGroup,
  movePinnedToGroup,
  movePinnedWithinGroup,
  pinnedGroups,
  pinnedSpecs,
} from "../src/model/pinned";
import {
  CURRENT_SETTINGS_VERSION,
  DEFAULT_SETTINGS,
  editorMenuEnabled,
  enabledToolbarPositions,
  normalizeSettings,
} from "../src/model/preferences";
import type { CommandSpec, PinnedCommand, Settings } from "../src/model/types";
import { readSettingKey, writeSettingKey } from "../src/settings";

const full = (): Settings => structuredClone(DEFAULT_SETTINGS);

const allGroups = (): RibbonGroup[] =>
  BUILT_IN_COMMAND_TABS.flatMap((tab) => [
    ...(tab.groups as readonly RibbonGroup[]),
  ]);

describe("normalizeSettings", () => {
  it("falls back to platform defaults for empty data", () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it("fills only the missing fields", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      desktop: { following: true },
    });
    expect(result.desktop).toEqual({
      top: true,
      following: true,
      fixed: false,
      editorMenu: true,
    });
    expect(result.mobile).toEqual(DEFAULT_SETTINGS.mobile);
  });

  it("keeps an explicit all-false platform", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      desktop: { top: false, following: false, fixed: false },
    });
    expect(result.desktop).toEqual({
      top: false,
      following: false,
      fixed: false,
      editorMenu: true,
    });
  });

  it("keeps an explicit auto-collapse and defaults it off", () => {
    expect(DEFAULT_SETTINGS.autoCollapseRibbon).toBe(false);
    expect(
      normalizeSettings({
        version: CURRENT_SETTINGS_VERSION,
        autoCollapseRibbon: true,
      }).autoCollapseRibbon,
    ).toBe(true);
    expect(
      normalizeSettings({
        version: CURRENT_SETTINGS_VERSION,
        autoCollapseRibbon: "yes",
      }).autoCollapseRibbon,
    ).toBe(false);
  });

  it("keeps an explicit single line ribbon and defaults it off", () => {
    expect(DEFAULT_SETTINGS.singleLineRibbon).toBe(false);
    expect(
      normalizeSettings({
        version: CURRENT_SETTINGS_VERSION,
        singleLineRibbon: true,
      }).singleLineRibbon,
    ).toBe(true);
    expect(
      normalizeSettings({
        version: CURRENT_SETTINGS_VERSION,
        singleLineRibbon: "yes",
      }).singleLineRibbon,
    ).toBe(false);
  });

  it("resets on a version mismatch or a wrong shape", () => {
    expect(normalizeSettings({ version: 0, desktop: { top: false } })).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(normalizeSettings("nonsense")).toEqual(DEFAULT_SETTINGS);
    expect(
      normalizeSettings({ version: CURRENT_SETTINGS_VERSION, desktop: 42 })
        .desktop,
    ).toEqual(DEFAULT_SETTINGS.desktop);
  });

  it("ignores non-boolean field values", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      desktop: { top: "yes" },
      enableOnMobile: 1,
    });
    expect(result.desktop.top).toBe(true);
    expect(result.enableOnMobile).toBe(true);
  });
});

describe("pinned commands", () => {
  const pinned = (overrides: Partial<PinnedCommand> = {}): PinnedCommand => ({
    commandId: "editor:toggle-bold",
    icon: "bold",
    name: "Bold",
    ...overrides,
  });

  it("drops entries that are not a usable command id", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      pinned: [
        pinned(),
        null,
        42,
        { icon: "bold", name: "Bold" },
        { commandId: "" },
      ],
    });
    expect(result.pinned).toEqual([pinned()]);
  });

  it("keeps one entry per command", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      pinned: [pinned(), pinned({ icon: "italic", name: "Italic" })],
    });
    expect(result.pinned).toEqual([pinned()]);
  });

  it("fills a missing icon and name", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      pinned: [{ commandId: "templater:insert" }],
    });
    expect(result.pinned).toEqual([
      {
        commandId: "templater:insert",
        icon: DEFAULT_PIN_ICON,
        name: "templater:insert",
      },
    ]);
  });

  it("keeps old entries and folds interleaved groups by first appearance", () => {
    const result = normalizeSettings({
      version: CURRENT_SETTINGS_VERSION,
      pinned: [
        pinned({ group: "Writing" }),
        pinned({ commandId: "editor:undo", group: "Review" }),
        pinned({ commandId: "editor:redo", group: "Writing" }),
        { commandId: "editor:copy", icon: "copy", name: "Copy", group: 42 },
      ],
    });
    expect(
      result.pinned.map(({ commandId, group }) => ({ commandId, group })),
    ).toEqual([
      { commandId: "editor:toggle-bold", group: "Writing" },
      { commandId: "editor:redo", group: "Writing" },
      { commandId: "editor:undo", group: "Review" },
      { commandId: "editor:copy", group: undefined },
    ]);
  });

  it("builds specs that forward to the command they name", () => {
    const registry = new Map([["editor:toggle-bold", "Toggle bold"]]);
    const specs = pinnedSpecs([pinned()], (commandId) =>
      registry.get(commandId),
    );
    expect(specs).toEqual([
      {
        registeredCommandId: "editor:toggle-bold",
        icon: "bold",
        id: "pinned:editor:toggle-bold",
        kind: "registered",
        name: "Toggle bold",
      },
    ]);
  });

  it("keeps group and command order separate", () => {
    const entries = [
      pinned({ group: "Writing" }),
      pinned({ commandId: "editor:undo", group: "Review" }),
      pinned({ commandId: "editor:redo", group: "Writing" }),
    ];
    expect(
      pinnedGroups(entries).map((group) => [
        group.name,
        group.commands.map((entry) => entry.commandId),
      ]),
    ).toEqual([
      ["Writing", ["editor:toggle-bold", "editor:redo"]],
      ["Review", ["editor:undo"]],
    ]);
    expect(
      movePinnedToGroup(entries, "editor:undo", "Writing").map(
        (entry) => entry.commandId,
      ),
    ).toEqual(["editor:toggle-bold", "editor:redo", "editor:undo"]);
    expect(
      movePinnedWithinGroup(
        movePinnedToGroup(entries, "editor:undo", "Writing"),
        "Writing",
        2,
        0,
      ).map((entry) => entry.commandId),
    ).toEqual(["editor:undo", "editor:toggle-bold", "editor:redo"]);
    expect(
      movePinnedGroup(
        movePinnedToGroup(entries, "editor:undo", "Writing"),
        1,
        0,
      ).map((entry) => entry.commandId),
    ).toEqual(["editor:toggle-bold", "editor:redo", "editor:undo"]);
  });
});

describe("enabledToolbarPositions", () => {
  it("returns nothing on mobile when mobile is disabled", () => {
    const settings = full();
    settings.enableOnMobile = false;
    expect(enabledToolbarPositions(settings, true)).toEqual([]);
    expect(enabledToolbarPositions(settings, false)).toEqual(["top"]);
  });

  it("does not mutate the stored settings", () => {
    const settings = full();
    settings.enableOnMobile = false;
    enabledToolbarPositions(settings, true);
    expect(settings.mobile.top).toBe(true);
  });

  it("reports every enabled position in a fixed order", () => {
    const settings = full();
    settings.desktop = {
      top: true,
      following: true,
      fixed: true,
      editorMenu: true,
    };
    expect(enabledToolbarPositions(settings, false)).toEqual([
      "top",
      "following",
      "fixed",
    ]);
  });
});

describe("editorMenuEnabled", () => {
  it("follows the platform's own switch and the mobile master switch", () => {
    const settings = full();
    expect(editorMenuEnabled(settings, false)).toBe(true);
    settings.desktop.editorMenu = false;
    expect(editorMenuEnabled(settings, false)).toBe(false);
    expect(editorMenuEnabled(settings, true)).toBe(true);
    settings.enableOnMobile = false;
    expect(editorMenuEnabled(settings, true)).toBe(false);
  });
});

describe("setting keys", () => {
  it("round-trips every nested key", () => {
    const settings = full();
    for (const key of [
      "desktop.top",
      "desktop.following",
      "desktop.fixed",
      "desktop.editorMenu",
      "mobile.top",
      "mobile.following",
      "mobile.fixed",
      "mobile.editorMenu",
      "enableOnMobile",
      "autoCollapseRibbon",
      "singleLineRibbon",
      "tableKeyNavigation",
      "padCellWidthWithSpaces",
      "sortTableOnHeaderClick",
    ] as const) {
      writeSettingKey(settings, key, true);
      expect(readSettingKey(settings, key)).toBe(true);
      writeSettingKey(settings, key, false);
      expect(readSettingKey(settings, key)).toBe(false);
    }
  });

  it("writes one platform without touching the other", () => {
    const settings = full();
    writeSettingKey(settings, "mobile.top", true);
    expect(settings.desktop).toEqual(DEFAULT_SETTINGS.desktop);
  });
});

describe("command table contract", () => {
  it("appends Pinned to the built-in command tabs and nowhere else", () => {
    expect(BUILT_IN_COMMAND_TABS.map((tab) => tab.id)).not.toContain("pinned");
    expect(RIBBON_TABS).toHaveLength(BUILT_IN_COMMAND_TABS.length + 1);
    expect(RIBBON_TABS.map((tab) => tab.id)).toEqual([
      ...BUILT_IN_COMMAND_TABS.map((tab) => tab.id),
      "pinned",
    ]);
  });

  // A command may appear in more than one tab; Pinned already does.
  it("places every ribbon command in at least one group", () => {
    const inDropdown = new Set(Object.values(DROPDOWN_ITEMS).flat());
    const expected = COMMANDS.map((spec) => spec.id).filter(
      (id) => !inDropdown.has(id),
    );
    const placed = allGroups().flatMap((group) => [...group.commands]);
    expect(new Set(placed)).toEqual(new Set(expected));
  });

  // Both the popover and the editor menu read items out of DROPDOWN_ITEMS.
  it("gives every drop-down button items to show", () => {
    const ownData = new Set([
      "case",
      "character-panel",
      "color",
      "font-family",
      "font-size",
      "highlight-color",
      "table-grid",
    ]);
    const empty = (COMMANDS as readonly CommandSpec[])
      .filter(
        (spec) =>
          spec.popup !== undefined &&
          !ownData.has(spec.popup) &&
          (DROPDOWN_ITEMS[spec.popup] ?? []).length === 0,
      )
      .map((spec) => spec.id);
    expect(empty).toEqual([]);
  });

  it("places every table command in the tab Word's Layout tab matches", () => {
    expect(BUILT_IN_COMMAND_TABS[3]?.groups.map((group) => group.name)).toEqual(
      ["Table", "Rows", "Columns", "Format", "Alignment", "Data"],
    );
    expect(BUILT_IN_COMMAND_TABS[1]?.groups[0]?.commands).toContain(
      "paste-as-table",
    );
    for (const spec of COMMANDS as readonly CommandSpec[])
      if (spec.id.startsWith("table-")) expect(spec.requiresTable).toBe(true);
  });

  it("keeps the compact subset valid and duplicate-free", () => {
    expect(new Set(COMPACT_ORDER).size).toBe(COMPACT_ORDER.length);
    for (const id of COMPACT_ORDER) expect(() => commandById(id)).not.toThrow();
  });

  it("gives every registered command its registry id", () => {
    for (const spec of COMMANDS)
      if (spec.kind === "registered")
        expect(spec.registeredCommandId).toBeTruthy();
  });

  it("keeps dropdown buttons off the command palette", () => {
    for (const spec of COMMANDS as readonly CommandSpec[]) {
      if (!spec.popup) {
        expect(spec.commandPalette).toBeUndefined();
        continue;
      }
      expect(spec.commandPalette).toBe(false);
      if (spec.popup in DROPDOWN_ITEMS)
        expect(DROPDOWN_ITEMS[spec.popup]?.length ?? 0).toBeGreaterThan(0);
    }
  });
});

describe("single line ribbon order", () => {
  const font = () =>
    allGroups().find((group) => group.name === "Font")?.commands ?? [];

  it("reads Word's stacked columns row by row", () => {
    expect(ribbonRowOrder(font())).toEqual([
      "font-family",
      "font-size",
      "change-case",
      "clear-formatting",
      "inline-math",
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "subscript",
      "superscript",
      "inline-code",
      "highlight",
      "highlight-color",
      "font-color",
    ]);
  });

  it("keeps every command and leaves a large-button group alone", () => {
    for (const group of allGroups()) {
      const ordered = ribbonRowOrder(group.commands);
      expect([...ordered].sort()).toEqual([...group.commands].sort());
      if (ordered.join() !== group.commands.join())
        expect(
          group.commands.some((id) =>
            (RIBBON_LARGE_COMMANDS as readonly string[]).includes(id),
          ),
        ).toBe(false);
    }
  });
});
