import type { CommandId } from "./command-table";

export interface RibbonGroup {
  readonly name: string;
  readonly commands: readonly CommandId[];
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
        commands: ["table", "convert-text-to-table", "paste-as-table"],
      },
      {
        name: "Illustrations",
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
      { name: "Media", commands: ["record-audio"] },
      {
        name: "Links",
        commands: [
          "internal-link",
          "external-link",
          "embed",
          "tag",
          "block-reference",
        ],
      },
      { name: "Comments", commands: ["comment"] },
      {
        name: "Text",
        commands: [
          "callout",
          "fold-callout",
          "code-block",
          "date-time",
          "drop-cap",
        ],
      },
      { name: "Symbols", commands: ["math-block", "emoji"] },
      { name: "Reference", commands: ["toc", "footnote"] },
    ],
  },
  {
    id: "view",
    name: "View",
    groups: [
      { name: "Views", commands: ["toggle-live-preview-source"] },
      {
        name: "Immersive",
        commands: ["focus-mode", "zen-mode", "typewriter-mode"],
      },
      {
        name: "Show",
        commands: [
          "show-whitespace",
          "show-line-numbers",
          "readable-line-length",
          "navigation-pane",
        ],
      },
      { name: "Zoom", commands: ["zoom-in", "zoom-out", "zoom-reset"] },
      { name: "Window", commands: ["split-right", "split-down"] },
      {
        name: "Outlining",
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
      { name: "Format", commands: ["table-format"] },
      {
        name: "Alignment",
        commands: [
          "table-align-column-left",
          "table-align-column-center",
          "table-align-column-right",
        ],
      },
      {
        name: "Data",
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
        commands: ["internal-link", "embed", "block-reference"],
      },
      {
        name: "Linked Views",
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
        commands: ["merge-lines", "split-lines", "reverse-lines", "duplicate"],
      },
      { name: "Sort", commands: ["sort-list", "sort-headings"] },
      {
        name: "Normalize",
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
