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
          "font-size",
          "bold",
          "italic",
          "underline",
          "strikethrough",
          "subscript",
          "superscript",
          "inline-code",
          "inline-math",
          "highlight",
          "highlight-color",
          "font-color",
          "clear-formatting",
          "change-case",
        ],
      },
      {
        name: "Paragraph",
        color: "green",
        priority: "first",
        commands: [
          "bullet-list",
          "numbered-list",
          "number-headings",
          "task-list",
          "quote",
          "decrease-indent",
          "increase-indent",
          "renumber-list",
          "sort-lines",
          "move-list-item-up",
          "move-list-item-down",
          "move-section-up",
          "move-section-down",
          "swap-line-up",
          "swap-line-down",
          "align-left",
          "align-center",
          "align-right",
          "align-justify",
          "horizontal-rule",
        ],
      },
      {
        name: "Styles",
        color: "cyan",
        commands: [
          "heading-1",
          "heading-2",
          "heading-3",
          "heading-4",
          "heading-5",
          "heading-6",
          "remove-heading",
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
        name: "Rows & Columns",
        color: "blue",
        priority: "first",
        commands: [
          "table-delete",
          "table-insert-rows-above",
          "table-insert-rows-below",
          "table-insert-columns-left",
          "table-insert-columns-right",
          "table-move-row-up",
          "table-move-row-down",
          "table-move-column-left",
          "table-move-column-right",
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
    id: "links",
    name: "Links",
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
