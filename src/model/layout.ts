import type { CommandId } from "./command-table";

/** Icon tints come from the theme palette; the large buttons of a group keep accent. */
export type RibbonIconColor =
  | "accent"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "cyan"
  | "blue"
  | "purple"
  | "pink";

/** A "first" group gives way before the others when the window narrows. */
export type RibbonPriority = "first" | "normal";

export interface RibbonGroup {
  readonly name: string;
  readonly commands: readonly CommandId[];
  readonly color?: RibbonIconColor;
  readonly priority?: "first";
  readonly iconOnly?: true;
}

interface RibbonTab {
  readonly id: string;
  readonly name: string;
  readonly groups: readonly RibbonGroup[];
}
export const BUILT_IN_COMMAND_TABS = [
  {
    id: "home",
    name: "Home",
    groups: [
      {
        name: "Clipboard",
        color: "purple",
        iconOnly: true,
        commands: [
          "paste",
          "cut",
          "copy",
          "format-painter",
          "paste-plain-text",
          "paste-uri-as-link",
        ],
      },
      {
        name: "Font",
        color: "blue",
        priority: "first",
        commands: [
          "font-family",
          "bold",
          "superscript",
          "font-size",
          "italic",
          "inline-code",
          "change-case",
          "underline",
          "highlight",
          "clear-formatting",
          "strikethrough",
          "highlight-color",
          "inline-math",
          "subscript",
          "font-color",
        ],
      },
      {
        name: "Paragraph",
        color: "green",
        priority: "first",
        commands: [
          "bullet-list",
          "align-left",
          "move-list-item-up",
          "numbered-list",
          "align-center",
          "move-list-item-down",
          "number-headings",
          "align-right",
          "move-section-up",
          "decrease-indent",
          "align-justify",
          "move-section-down",
          "increase-indent",
          "quote",
          "swap-line-up",
          "renumber-list",
          "task-list",
          "swap-line-down",
          "sort-lines",
          "horizontal-rule",
        ],
      },
      {
        name: "Styles",
        color: "cyan",
        commands: [
          "heading-1",
          "heading-4",
          "heading-6",
          "heading-2",
          "heading-5",
          "remove-heading",
          "heading-3",
        ],
      },
      {
        name: "Editing",
        color: "orange",
        commands: ["undo", "redo", "find-replace", "select"],
      },
    ],
  },
  {
    id: "insert",
    name: "Insert",
    groups: [
      {
        name: "Tables",
        color: "blue",
        commands: ["table", "convert-text-to-table", "paste-as-table"],
      },
      {
        name: "Illustrations",
        color: "purple",
        priority: "first",
        commands: [
          "attach-file",
          "image-size",
          "image-size-all",
          "image-alt",
          "image-caption",
          "image-reset",
          "image-convert-syntax",
          "chart",
        ],
      },
      { name: "Media", color: "red", commands: ["record-audio"] },
      {
        name: "Links",
        color: "blue",
        commands: [
          "internal-link",
          "external-link",
          "embed",
          "tag",
          "block-reference",
        ],
      },
      { name: "Comments", color: "yellow", commands: ["comment"] },
      {
        name: "Text",
        color: "orange",
        commands: [
          "callout",
          "fold-callout",
          "code-block",
          "date-time",
          "insert-date",
          "insert-time",
          "drop-cap",
        ],
      },
      {
        name: "Symbols",
        color: "pink",
        commands: ["math-block", "emoji"],
      },
      { name: "Reference", color: "cyan", commands: ["toc", "footnote"] },
    ],
  },
  {
    id: "view",
    name: "View",
    groups: [
      {
        name: "Views",
        color: "accent",
        commands: ["toggle-live-preview-source"],
      },
      {
        name: "Immersive",
        color: "purple",
        commands: ["focus-mode", "zen-mode", "typewriter-mode"],
      },
      {
        name: "Show",
        color: "blue",
        commands: [
          "show-whitespace",
          "show-line-numbers",
          "readable-line-length",
          "navigation-pane",
        ],
      },
      {
        name: "Zoom",
        color: "green",
        commands: ["zoom-in", "zoom-out", "zoom-reset"],
      },
      {
        name: "Window",
        color: "cyan",
        commands: ["split-right", "split-down"],
      },
      {
        name: "Outlining",
        color: "orange",
        commands: ["collapse", "expand", "collapse-all", "expand-all"],
      },
    ],
  },
  {
    id: "table",
    name: "Table",
    groups: [
      {
        name: "Table",
        color: "red",
        priority: "first",
        commands: ["table", "table-delete-table"],
      },
      {
        name: "Rows",
        color: "blue",
        commands: [
          "table-insert-rows-above",
          "table-insert-rows-below",
          "table-delete-rows",
          "table-move-row-up",
          "table-move-row-down",
          "table-duplicate-rows",
        ],
      },
      {
        name: "Columns",
        color: "blue",
        commands: [
          "table-insert-columns-left",
          "table-insert-columns-right",
          "table-delete-columns",
          "table-move-column-left",
          "table-move-column-right",
          "table-duplicate-columns",
        ],
      },
      { name: "Format", color: "purple", commands: ["table-format"] },
      {
        name: "Alignment",
        color: "cyan",
        commands: [
          "table-align-column-left",
          "table-align-column-center",
          "table-align-column-right",
        ],
      },
      {
        name: "Data",
        color: "green",
        commands: [
          "table-sort",
          "table-remove-duplicate-rows",
          "table-transpose",
          "table-convert-to-text",
          "table-copy-as",
        ],
      },
    ],
  },
  {
    id: "vault",
    name: "Vault",
    groups: [
      {
        name: "Wiki Links",
        color: "blue",
        commands: ["internal-link", "embed", "block-reference"],
      },
      {
        name: "Linked Views",
        color: "cyan",
        commands: [
          "backlinks",
          "outgoing-links",
          "graph-view",
          "local-graph",
          "random-note",
        ],
      },
    ],
  },
  {
    id: "utilities",
    name: "Utilities",
    groups: [
      {
        name: "Lines",
        color: "orange",
        commands: ["merge-lines", "split-lines", "reverse-lines", "duplicate"],
      },
      {
        name: "Sort",
        color: "green",
        commands: ["sort-list", "sort-headings"],
      },
      {
        name: "Normalize",
        color: "purple",
        commands: ["smart-punctuation", "cjk-spacing", "clean-up"],
      },
    ],
  },
] as const satisfies readonly RibbonTab[];

/** Not in `BUILT_IN_COMMAND_TABS`: its buttons are user data. */
export const PINNED_TAB = {
  id: "pinned",
  name: "Pinned",
  groups: [],
} as const satisfies RibbonTab;

export const RIBBON_TABS = [...BUILT_IN_COMMAND_TABS, PINNED_TAB] as const;

export type TabId = (typeof RIBBON_TABS)[number]["id"];

/** Word's own large buttons: one main action per group, icon above the label. */
export const RIBBON_LARGE_COMMANDS: readonly CommandId[] = [
  "paste",
  "table",
  "attach-file",
  "internal-link",
  "emoji",
  "toggle-live-preview-source",
  "zoom-in",
  "zoom-out",
  "zoom-reset",
];

/** Word stacks three buttons per column; the single line ribbon reads those as rows. */
export function ribbonRowOrder(ids: readonly CommandId[]): CommandId[] {
  const large = RIBBON_LARGE_COMMANDS as readonly string[];
  // A large button owns its column, so the group already reads left to right.
  if (ids.some((id) => large.includes(id))) return [...ids];
  const columns: CommandId[][] = [];
  let column: CommandId[] = [];
  for (const id of ids) {
    column.push(id);
    if (column.length === 3) {
      columns.push(column);
      column = [];
    }
  }
  if (column.length) columns.push(column);
  const ordered: CommandId[] = [];
  for (let row = 0; row < 3; row++)
    for (const items of columns) {
      const id = items[row];
      if (id) ordered.push(id);
    }
  return ordered;
}

export const COMPACT_GROUPS = [
  ["bold", "italic", "underline", "strikethrough", "highlight"],
  [
    "bullet-list",
    "numbered-list",
    "task-list",
    "quote",
    "decrease-indent",
    "increase-indent",
  ],
  ["undo", "redo"],
] as const satisfies readonly (readonly CommandId[])[];

export const COMPACT_ORDER = COMPACT_GROUPS.flat() as readonly CommandId[];
