# Awesome Format Bar — Product Requirements

> An Obsidian plugin that adds a Word-like toolbar to the editor, so users who don't memorize shortcuts or Markdown syntax can still apply everyday formatting.

---

## 1. Overview

**Positioning:** turn Markdown editing from *remembering syntax* into *clicking a button*.

Obsidian is efficient for people fluent in Markdown, but newcomers face a syntax barrier. The plugin overlays a visual toolbar on the editor that covers high-frequency formatting while keeping notes plain text: everything it produces is standard Markdown, Obsidian Markdown, or — where Markdown falls short — inline HTML.

Markdown also has no syntax for the characters people actually want — an emoji, an arrow, an en dash. So the plugin carries its own: **Emoji & Symbols** is one button that opens a searchable panel of about 2,140 entries, bundled with the plugin and available offline.

---

## 2. Users and Scenarios

| User | Scenario | Core need | Typical flow |
|---|---|---|---|
| Newcomers from Word / Notion | Everyday note-taking | Format without learning Markdown | Select a phrase, click **Bold** |
| Heavy note-takers (meetings, journals) | Lots of lists and formatting | Indent, renumber, quick bold and highlight | Fix a broken list with **Renumber List**; un-wrap a pasted paragraph with **Merge Lines** |
| Touch-device users | Editing on a phone | A fixed toolbar within thumb reach | Format from the Fixed position |
| Journal and diary writers | Emoji, kaomoji and symbols in notes | Pick characters without leaving the editor | Drop several emoji in from **Emoji & Symbols** |

---

## 3. Design Principles

1. **Word terminology** — reuse existing muscle memory.
2. **Only what the Markdown ecosystem can express** — standard Markdown first, then Obsidian syntax, then inline HTML (Underline, Superscript, Subscript, alignment, Font Color, Highlight Color, Font Size, Font Family). No Word concepts Markdown lacks.
3. **Forward, don't rebuild** — where Obsidian already provides a command (Internal Link, Clear Formatting), the toolbar forwards to it. Insert Table is the one exception: Obsidian's command always writes a 2 × 2 table, and a size cannot be forwarded, so the toolbar builds it.
4. **Minimal UI** — follow the active theme; icons from Obsidian's built-in Lucide set (§7).
5. **Fixed layout, zero configuration** — except the **Pinned** tab, because only the user knows which commands deserve a toolbar spot.
6. **Self-contained** — the character data ships inside the plugin. No network calls, no accounts, nothing to sync; the output is plain Unicode that any Markdown reader renders.

---

## 4. Toolbar

### Positions

The three positions are not mutually exclusive: each can be toggled independently and combined freely, and every enabled position renders its own instance sharing the same commands and availability states.

| Position | Layout | Shown |
|---|---|---|
| **Top** | Ribbon | Across the top of the window on desktop while that window has a note in editing mode; above the editor on mobile; highest information density |
| **Following** | Compact | Floats above the selection when text is selected; never covers it |
| **Fixed** | Compact | Always, pinned to the bottom of the editor |

Defaults: Top only. Turning every position off keeps it off.

On desktop the Top ribbon is one bar per window, inserted above the workspace so it spans the whole window and is shared by every split pane. It follows the active view's state and shows while that window holds a note in editing mode, either Source or Live Preview; Reading view, other view types and Canvas boards hide the bar and the title-bar clearance it needs. On mobile it stays inside each editor view. Following, Fixed and Editor menu stay per-view on both platforms.

In a Canvas text card only Following renders: Top and Fixed would frame the whole board, not the card.

### Layouts

**Ribbon** — seven tabs (Home, Insert, View, Table, Vault, Utilities, Pinned), each split into groups separated by a divider, with the group name below the buttons. A group's main action is a large button with its icon above the label; the rest are small buttons with an icon and label, stacked three high in columns. Pinned is always last; its groups are user-defined and it stays visible with a hint and edit button when empty.

On desktop the tab row sits in the title bar area: Undo / Redo on the left, the seven tabs, an empty drag strip, then a search field and the collapse button on the right; frameless Windows, Linux and macOS leave room for their window buttons. As the window narrows, groups shrink one level at a time, the widest groups first: large buttons become small, then all buttons lose their labels, then a group folds into one drop-down, and finally groups move into **More** at the right end. Tab labels that no longer fit go into a drop-down at the end of the tab row, which keeps the active tab visible. The ribbon never shows a horizontal scroll bar. **Single Line Ribbon** (off) shows the active tab's commands as uniform icons in one row, wrapping onto second and third rows when the window is narrow. Group names, button text and the four-level shrink give way to a wrapping row; group dividers stay, and each button's tooltip still carries its name and hotkey. Commands read row by row out of Word's three-high columns, so Font Family is followed by Font Size; a group with a large button keeps its left-to-right order.

**Compact**

```
│ B I U S H │ • 1. ☑ ” ⇥ ⇤ │ ↶ ↷ │ ⋯ │
```

A fixed built-in subset of commands, grouped by dividers. Buttons that don't fit collapse into the overflow menu (`⋯`), which also carries the rest of the command table: the folded buttons first under *Hidden by width*, then every Ribbon group under a `Tab · Group` heading, then Pinned — so anything the bar cannot show is still one click away.

### Editor suggestions

Beside the toolbar, typing an opening code fence — three or more backticks or tildes, with up to three spaces of indent — opens Obsidian's own suggestion popover with a bundled list of about sixty language identifiers. Putting the caret on an existing fence's info string opens it too, filtered by the fragment before the caret, and editing that line re-filters as it goes. Matching prefers exact and prefix hits over substrings, and aliases such as `py`, `js` and `yml` insert the canonical Prism identifier, the one Reading view renders. The list is fixed and offline, with no setting, command or toolbar button of its own, so the command counts stay as they are.

Picking a suggestion writes only the first token of the info string, so `title=demo` and later attributes survive; a block without a matching closing fence gets one, and the caret lands inside the block. Closing fences, code block bodies and `$$` math fences never trigger it, and moving the caret off the info line closes the popover. When another code-block language suggester is enabled, this one stays unregistered so two popovers never stack.

---

## 5. Commands

**211 built-in commands** across 6 tabs and 30 groups, plus the Pinned tab. Drop-down items stay under their parent buttons, while the other commands are registered in the command palette, so users can assign their own shortcuts. That leaves **194** palette entries: the 17 left out are the 16 drop-down parents and the emoji panel, which only open a menu instead of acting.

### Tab 1 · Home

- **Clipboard** — Paste, Cut, Copy, Format Painter, Paste as Plain Text, Paste URI as Link
- **Font** — Font Family, Font Size, Change Case, Clear Formatting, Inline Math, Bold, Italic, Underline, Strikethrough, Subscript, Superscript, Inline Code, Highlight, Highlight Color, Font Color
- **Paragraph** — Bullet List, Numbered List, Number Headings ▼ (Number Headings 1. 1.1. 1.1.1., Number Headings 1) a) i), Number Headings I. A. 1., No Numbering), Decrease Indent, Increase Indent, Renumber List, Sort Lines, Align Left, Align Center, Align Right, Align Justify, Quote, Task List, Horizontal Rule, Move List Item Up, Move List Item Down, Move Section Up, Move Section Down, Swap Line Up, Swap Line Down
- **Styles** — Heading 1–6, Remove Heading
- **Editing** — Undo, Redo, Find and Replace, Select ▼ (Select All, Select Text with Similar Formatting, Select Section)

The window ribbon's tab row already carries Undo / Redo in its quick-access strip, so that ribbon's Editing group renders only Find and Replace and Select ▼. Other ribbon positions keep all four.

**Paste URI as Link** reads one URI with a scheme from the clipboard and wraps each selected range as a Markdown link using an angle-bracket destination. It requires a selection and leaves regular Paste unchanged. Word keeps its paste variants in this group too, which is why it sits with Paste as Plain Text rather than with the links on Insert.

**Format Painter** copies the character formatting of a selection and assigns it to the next one: what the source lacks is stripped from the target, so painting from plain text clears formatting. One click paints once and puts the brush down; double-clicking the button keeps it on until Esc. It carries bold, italic, strikethrough, highlight, highlight color, underline, subscript, superscript, font color, font size and font family — and nothing else: inline code, inline math, links and block-level marks are left alone in both directions. The interaction needs a mouse, so the button is greyed out on mobile.

**Select All** selects the whole note. Obsidian's editor context menu has it but registers no command for it, so it cannot be pinned from the palette either — which is why the bar carries it.

**Select Text with Similar Formatting** takes the innermost inline mark under the caret as its sample and selects the text of every run wearing it: bold with bold, a yellow highlight with the other yellow highlights but not a red one, and one `<span style="…">` with the spans carrying the same style. A selection works as the sample too, and the innermost mark wins either way — at the italic inside a bold it is the italic that decides. A run is the text between the marks, never the marks themselves, so what the user ends up with is exactly what they can retype. Fenced code is not text to read, and neither is the inside of a code span or of an inline formula: an asterisk there is an asterisk, not an emphasis. Where the caret sits on plain text — or on an asterisk between two spaces — nothing is selected, and a notice says so.

**Move List Item Up / Down** moves the list item at a single collapsed caret together with its continuation lines and every nested item. It swaps with the adjacent sibling; at a sibling boundary, the first child can move to the end of the previous parent and the last child can move to the start of the next parent. It never crosses a blank line, code fence or heading, and does nothing for a heading, non-list text, selection or multiple carets. Ordered lists are renumbered after a move, and the caret follows the moved item.

**Move Section Up / Down** moves the heading at the caret and everything under it — its body and every section nested in it — one place earlier or later among its siblings. It swaps with the adjacent section at its own level; at the ends of a level a nested section leaves its parent and joins the neighbouring one on that side, while a top-level section has nowhere to go and is left alone. The caret keeps its line and column inside the section it moved, and one move is one undo step. Text above the first heading, front matter and anything inside a code fence are not part of the outline, so a caret there does nothing. Numbering written by **Number Headings ▼** travels with the text and is not renumbered: run it again after a move.

**Select Section** selects the heading at the caret and everything under it, so one command hands a whole section to Copy, Delete or another note. Trailing blank lines are left out of the selection. Like the two moves, it does nothing above the first heading or in a note with no headings.

**Number Headings ▼** writes outline numbering on every heading of the note, and **No Numbering** takes it back off. Its scope is the whole note, because numbering that stopped at a selection would carry on from the wrong number below it. Three presets: `1. 1.1. 1.1.1.` (each level shows its ancestors' numbers), and `1) a) i)` and `I. A. 1.` (Word's multilevel list: each level numbered in its own style, without the ancestors). Every number ends in `.` or `)`, and that is what makes a number this plugin wrote findable again: a heading that merely starts with one — `## 2024 in review` — is left alone, and picking another preset replaces the numbers instead of stacking one scheme on top of the last. A level skipped on the way down counts as `1` at every step, so a `##` followed by a `####` is `1.1.1.`. A heading inside a code fence or quoted into a callout is not a heading here, and front matter is skipped so a YAML `# comment` is never numbered. The numbers are written into the heading text itself, so they appear in the outline, in search and in `[[#links]]` — renumbering a note therefore breaks links that point at the old heading text.

### Tab 2 · Insert

- **Tables** — Table ▼, Convert Text to Table, Paste as Table
- **Illustrations** — Attach File, Image Size ▼ (100 px, 200 px, 300 px, 400 px, 600 px, Original Size), All Images ▼ (All Images 100 px, All Images 200 px, All Images 300 px, All Images 400 px, All Images 600 px, All Images Original Size), Alt Text, Caption, Reset Picture, Convert Syntax, **Chart ▼** (Flowchart, Sequence Diagram, Class Diagram, State Diagram, Entity Relationship, User Journey, Gantt, Pie Chart, Quadrant Chart, Requirement Diagram, Git Graph, Mindmap, Timeline, Sankey Diagram, XY Chart, Block Diagram, Architecture Diagram, Packet Diagram, Kanban Board, Radar Chart, Treemap, C4 Diagram, Ishikawa Diagram, Venn Diagram, Swimlane Diagram, Agent Flow, Use Case Diagram, Tree View, Railroad Diagram, Cynefin Framework, Wardley Map, Event Modeling)
- **Media** — Record Audio
- **Links** — Internal Link, External Link, Embed, Tag, Block Reference
- **Comments** — Comment
- **Text** — Callout ▼ (Note Callout, Abstract Callout, Info Callout, Tip Callout, Success Callout, Question Callout, Warning Callout, Failure Callout, Danger Callout, Bug Callout, Example Callout, Quote Callout), **Fold Callout**, Code Block, Date and Time (`YYYY-MM-DD HH:mm`), **Insert Date** (`YYYY-MM-DD`), **Insert Time** (`HH:mm`), **Drop Cap** — floats the first character of the paragraph under the caret so the lines below wrap around it, and takes it off again on a second run. It needs no selection. It writes `<span style="float:left;font-size:3.4em;line-height:.85;padding-right:.06em">` around that one character, or `2.2em` for a full-width one, which reads far larger than a latin one at the same `em`. It adds nothing to a heading, a list item, a quote, a callout, a fenced line, front matter, a table row, or text opening on punctuation, but it does take a cap off any of them, so one written before a heading marker can still be removed. A paragraph already wrapped by **Align** gets its cap on the line below the wrapper. One run moves a whole multi-paragraph selection the same way, decided by its first paragraph: half added and half removed is never a result.
- **Symbols** — Math Block, Emoji & Symbols
- **Reference** — **Table of Contents** writes a snapshot after the paragraph at the caret: a bold title followed by one nested `- [[#Heading|Heading]]` link per heading; headings inside code fences, quoted into callouts or written inside front matter are ignored. **Footnote** forwards to Obsidian's footnote command.

Every Illustrations command except **Attach File** and **All Images ▼** acts on the picture the caret is on and greys out when the line holds none: `![alt](url)` always counts as one, and `![[file]]` counts when its extension is an image one, so an embedded note, PDF or audio leaves them dark. **Image Size ▼** writes or replaces Obsidian's own width (`![[a.png|300]]`), and **Original Size** drops it; the width is whichever pipe segment looks like a size, so an alias written by hand is kept and the size goes after it (`![[a.png|pic 1|300]]`), and inside a table cell the pipe is escaped as `\|`. **All Images ▼** writes the same width on every picture in the note, so it ignores the caret and never greys out. **Alt Text** writes the alt text of one picture and selects it — the first pipe segment of a wiki embed, the brackets of a Markdown image — or selects the one already there; the width is kept either way, and **Reset Picture** drops both again. **Convert Syntax** swaps one picture between `![[a.png]]` and `![](a.png)`, carrying the alt text and the width across and trading a space for `%20` so the link stays valid; an external URL cannot become a wiki embed, so those are left alone. **Caption** writes `*Caption*` on the line below the picture and selects it, or selects the caption already there instead of writing a second one; written at the picture's own line end, it lands inside the `<div>` a centred picture is wrapped in. Centring a picture needs no command of its own: a picture alone on a line *is* a paragraph, so **Align Center** (Home · Paragraph) does it.

**Fold Callout** cycles the fold marker of the callout the caret is in: a plain `> [!note]` becomes `> [!note]-` (folded), then `> [!note]+` (open, still foldable), then the plain head again. Only the marker is written, so a custom title after `]` and every body line stay as they were. A caret anywhere in the callout finds its head by walking up the quoted lines; a selection or several carets fold each callout they touch once. Nested callouts use their own head, quoted text without a callout head is left alone, and a lookalike inside a code fence is skipped.

**Chart ▼** writes a `mermaid` block. Obsidian renders every Mermaid diagram itself and registers no command to write one, so the button is the entry point. Each of the thirty-two items is one diagram type, and each writes the smallest diagram of that type that renders: an empty `mermaid` block is not a blank waiting to be filled in but a parse error, which is why nothing here writes one. The block is written as a block of its own, with blank lines added on either side when the neighbours are not already blank, and it replaces the selection — text selected beforehand is not wrapped, because Markdown is not diagram source. The caret is left at the end of the last line inside the block, not after the closing fence, and several cursors write one diagram each. **Gantt** is the one item that is not fixed text: its task is dated with today's date, `YYYY-MM-DD`. The thirty-two types are the diagram types of Mermaid 12.1, the syntax Obsidian 1.15 draws with its own Pele renderer; the last nineteen, from **Sankey Diagram** on, are ones Mermaid still marks beta or added only recently, so their syntax may move under a future Obsidian. Older `-beta` keywords are still accepted — `sankey-beta`, `venn-beta` and the rest are written as they are, not renamed. Nothing is remembered between uses and nothing is validated: what Pele makes of the text is Pele's business. Obsidian 1.15 removed the per-vault prompt that used to gate the first diagram, so there is no switch for this plugin to touch.

**Table ▼** opens Word's size grid: ten columns by eight rows, swept with the pointer, with the size spelled out above it as `3 × 4 Table` — columns first, the way Word labels them. The size counts the header, so the origin cell is 2 × 2, the same table Obsidian's own Insert table writes, and one row — a header alone — is never on offer. The grid is a single tab stop: arrows move the size, Enter or a click inserts it, Esc closes. The table is written as a block of its own, with blank lines added on either side when the neighbours are not already blank, and the caret is left in the first header cell. Nothing is remembered between uses: the grid always opens at 2 × 2.

**Record Audio** is one button over the two commands Obsidian's own recorder registers, which answer only in each other's absence: **start** while nothing is recording, **stop** while something is. It starts a recording, or stops the one running, and forwards to whichever command is live — the recording, its file and the embed at the caret are Obsidian's own work, not this plugin's. While it records the button stays lit and its tooltip counts `00:42`: the recorder keeps that state to itself, so the bar asks once a second, which is also how a recording begun from Obsidian's own microphone button lights the button here. The recording lands among the note's attachments under the recorder's own name (`Recording 20261024104512`) and is embedded where the caret is, the way Obsidian always does it. A start the system refuses — no microphone, no permission — is reported by the button, because the recorder hangs that message on its own ribbon button, which a user running it from here may never have on screen. Nothing is transcribed: speech to text is not something Obsidian offers, and it would not run offline.

### Tab 3 · View

Group order follows Word's own View tab.

- **Views** — **Live Preview/Source** forwards to Obsidian's built-in editing-mode command. Word's corresponding group contains Read Mode, Print Layout and Web Layout.
- **Immersive** — **Focus Mode** collapses both sidebars. **Zen Mode** puts the note itself into real fullscreen. **Typewriter Mode** parks the caret line at the middle of the editor, highlights it and dims the rest. Word keeps Focus here too; its other half there, Immersive Reader, has no Markdown equivalent.
- **Show** — **Show Whitespace** marks every space with a dot and every tab with an arrow, and draws any space that isn't a plain one — NBSP, ideographic, EN/EM — in orange, so the wrong space is visible where it was typed. Zero-width and control characters — ZWSP, ZWNJ/ZWJ, LRM/RLM, soft hyphen, word joiner, BOM, invisible math operators — have no width to paint on, so each is replaced by a small orange marker whose tooltip names the codepoint. It draws in Source mode only. Neither line ends nor line breaks are marked. **Show Line Numbers** and **Readable Line Length** are Obsidian's own settings. **Navigation Pane** opens Obsidian's Outline: Word's Navigation Pane is that same panel of headings, while Word's **Outline** is a view mode that replaces the whole document.
- **Zoom** — **Zoom In**, **Zoom Out** and **100%** scale the window. Word's Zoom group calls the last one 100%; it is Obsidian's Reset Zoom. Desktop only — Obsidian registers no zoom commands elsewhere, so the buttons grey out.
- **Window** — **Split Right** and **Split Down** open the note in a second pane, Word's Split. Word's other Window commands are window management Obsidian does not have; its New Window is this, not a second app window.
- **Outlining** — **Collapse**, **Expand**, **Collapse All** and **Expand All**. Word keeps these on the Outlining tab that appears inside Outline view, so they sit last here rather than on the main tab. Collapse toggles the fold at the caret; Expand unfolds one level, because Obsidian has no unfold-one command and folding less is the closest it offers.

### Tab 4 · Table

Button placement follows the parts of Word's **Table Layout** tab that apply to Markdown tables, with Rows & Columns split into **Table**, **Rows** and **Columns** so each button sits with the object it acts on. **Alignment** and **Data** are Word's own groups in Word's own order. **Format** has no counterpart there — Word sizes cells, Markdown pads them to line the pipes up — so it keeps the slot Word gives Cell Size, and its name is this plugin's own. The first group carries the large **Table** button from Insert · Tables next to a small **Delete Table**; Rows and Columns each stack three small buttons per column, insert and delete first, then the two moves and Duplicate.

- **Table** — Table, Delete Table
- **Rows** — Insert Rows Above, Insert Rows Below, Delete Rows, Move Row Up, Move Row Down, Duplicate Rows
- **Columns** — Insert Columns to the Left, Insert Columns to the Right, Delete Columns, Move Column Left, Move Column Right, Duplicate Columns
- **Format** — Format Tables ▼ (Format Table, Format All Tables)
- **Alignment** — Align Column Left, Align Column Center, Align Column Right
- **Data** — Sort Rows ▼ (Sort Rows A to Z, Sort Rows Z to A), Remove Duplicate Rows, Transpose Table, Convert Table to Text, Copy as ▼ (TSV, CSV, JSON, Markdown): puts the table the caret is in on the clipboard in the chosen format, leaving the note alone.

**Paste as Table** converts tab- or comma-separated clipboard text into an aligned Markdown table at the cursor. Explicit command only; regular Paste is untouched. It sits on Insert · Tables next to the other two ways to get a table, because it is the only one of the three that stays live wherever the editor is.

**Convert Table to Text** writes the table out as one tab-separated line per row, header included; **Convert Text to Table** (Insert · Tables) is its exact inverse, and **Paste as Table** is the same conversion fed from the clipboard instead of the selection. Tab is the delimiter because it is what a spreadsheet puts on the clipboard: the three commands round-trip without a setting. **Copy as ▼** is the same write in four formats: **TSV** (tab-separated, what a spreadsheet itself puts on the clipboard), **CSV** (comma-separated), **JSON** — one object per body row, keyed by the header, every value left a string, since a `007` or `1.50` turned into a number is data loss — and **Markdown** (the table re-rendered, ready to paste into another note). A blank or repeated header cell cannot be a key, so those become `column-3` and `name-2`, the way Excel's Power Query names them. Each format quotes a cell that holds the delimiter, a quote or a line break, and pads a short row out to the widest one. All four go to the clipboard rather than into the note, because a table dumped into a note as text is just noise. **Remove Duplicate Rows** is Excel's Remove Duplicates: of a set of identical rows the first stays and the rest go, and a row counts as identical only when every cell matches — one cell apart and both survive. The header is never compared and never dropped, and a table with nothing to remove is left alone rather than rewritten.

**Delete Rows**, **Delete Columns** and **Delete Table** are Word's three ways out, now three buttons of their own: **Delete Rows** and **Delete Columns** drop the row or column the caret is in, and **Delete Table** drops the whole block, taking the newline above it when the table ends the file. Deleting the last row deletes the table too, since a header alone is not a table; deleting the last column empties the cells instead, because the header is worth keeping.

**Duplicate Rows** copies the caret's row into the row below; **Duplicate Columns** copies the caret's column into the column to its right, carrying that column's alignment along. Both park the caret in the same row or column on the copy, so a second click duplicates the copy. They are built here rather than forwarded: Obsidian's own `editor:table-row-copy` and `editor:table-col-copy` need Live Preview's table cell and answer false in Source mode.

Column-level names (*Align Column…*, *Sort Rows…*) distinguish these from the paragraph-level Align and Sort Lines on Home. Every command here greys out when the caret is not inside a table, apart from **Table**, which opens the size picker and stays live anywhere.

### Tab 5 · Vault

- **Wiki Links** — **Internal Link** and **Embed** forward to `editor:insert-wikilink` and `editor:insert-embed`; **Block Reference** writes a block id. These three also stay on Insert · Links, so a command may appear in more than one built-in tab.
- **Linked Views** — **Backlinks**, **Outgoing Links**, **Graph View**, **Local Graph** and **Random Note** forward to `backlink:open`, `outgoing-links:open`, `graph:open`, `graph:open-local` and `random-note`. The side-pane `open` commands are used in place of their `open-for-current` split-view counterparts, so the buttons stay live on mobile and do not depend on `checkCallback`. Local Graph still needs an active file.

### Tab 6 · Utilities

- **Lines** — **Merge Lines** joins a run of lines into one; **Split Lines** breaks them at the punctuation the selection uses most, out of `、 ， , ; ； | ·`; **Reverse Lines** flips the order of each run. None of the three crosses a blank line or a code fence, and a line with nothing to do is left alone. **Duplicate** copies the line at the caret, or the selection.
- **Sort** — two sorts that read structure rather than lines. **Sort List** sorts a list level by level: an item keeps its own body and its own children, and ordered items come out renumbered. **Sort Headings** reorders each level of the note's outline and carries every section's body along with it; its scope is the whole note, and a heading quoted in a callout, written inside a code fence or standing in front matter counts as body text, not as a heading.
- **Normalize** — **Smart Punctuation** converts straight quotes, double hyphens and three periods in the selected text to typographic punctuation. **CJK Spacing** normalizes spaces between CJK and Latin letters or numbers. Both are explicit commands and skip inline code and fenced code. **Clean Up** contains six explicit whole-note or selected-range actions: Remove Trailing Spaces, Collapse Blank Lines, Convert Bare URLs, Normalize Emphasis & Strong, Normalize Bullet Style and Remove Invisible Characters. The last drops ZWSP, word joiner, BOM and soft hyphen, and turns NBSP into a plain space; it leaves ZWJ, ZWNJ and the direction marks alone, because ZWJ is what holds an emoji family together and ZWNJ with the marks carry meaning in Persian, Arabic and Hebrew. Every other odd space — EN, EM, ideographic — is someone's layout and is left as it is.

### Tab 7 · Pinned

Pin **any command from the command palette** — core commands, other plugins' commands, or this plugin's own 194 — to the toolbar with an icon of your choice. The built-in set is the intersection of what most people use often; the one or two commands a given user can't live without usually fall outside it.

| Item | Convention |
|---|---|
| Source | Every command available in the command palette; no filtering |
| Icon | Any Lucide icon; defaults to `command` |
| Group name | Optional user label on each pinned command; missing means **General** |
| Position | Last tab of the Ribbon; last section of the Compact overflow menu |
| When empty | Tab stays visible with the hint "No pinned commands yet." and an edit button |
| Execution | Identical to running the command from the command palette |
| Missing command | Button is disabled; pinned data is kept, so reinstalling restores it |
| Adding | Pinned's manager; Settings keeps a fallback entry |
| Order | Drag groups and commands separately; commands stay contiguous within their group |

Pinned's manager opens from the Pinned tab's edit button and shows command names, group labels and drag handles. Normal toolbar buttons never become editable: the manager is a separate editing state. A command can move to an existing group or create a new named group; empty groups are not stored. The persisted data remains the existing flat `pinned` array with one optional `group` field per entry, so entries without it remain in General. Group order is the first appearance order in that array; the manager compacts every change so one group cannot appear in two separated blocks.

### Font Color and Highlight Color

Font Color is a drop-down palette of the 10 standard colors, matching Word's Font Color button. Highlight Color is a palette of 16 — Word's 15 highlighter colors plus Orange — laid out as the six Obsidian renders natively (Yellow, Red, Orange, Green, Blue, Violet) followed by Word's other ten.

**The leading six go out as Obsidian's own colored highlight, `==🟡text==`**: an emoji right after the opening `==` names the color; Obsidian strips it in Reading view and draws a swatch in its place in Live Preview. **The other ten, and any color from More Colors…, are written as inline HTML `<span style="background:…">`** — Markdown has no syntax for them. A swatch for the six shows the theme variable that decides the color on screen rather than the hex, because the two are not the same color: Obsidian mixes each of the six into the background at 30%.

**Highlight**, the button beside it, forwards to Obsidian, which writes `==text==` with no emoji. That color is the theme's `--text-highlight-bg`, which falls back to yellow but is not one of the six: the palette is the way to get a color the plugin can vouch for.

Both share the same behavior otherwise:

- **No Color** takes a highlight away whole, `==` markers and all; on a span it clears the background and drops the span once it carries nothing else.
- **More Colors…** opens a hue/saturation panel with a hex field, an **Ok** and a **Cancel**. The color is applied only on **Ok**.
- A color repeats rather than toggles: picking the color a highlight already wears leaves it as it is, and **No Color** is what takes it off.
- No last-used color is remembered; the palette always opens in the same state.
- Nothing happens without a selection.

### Font Family

A drop-down of named fonts grouped by kind, writing `<span style="font-family:…">`. **Default** clears the property. Nothing happens without a selection.

Groups: **Generic** (Default, then the five CSS generic families), **Serif**, **Sans Serif**, **Monospace**, **Handwriting & Display**, **Chinese**, **Emoji**, and **Local fonts** — every other family the machine reports, desktop only.

Every entry but the generic families carries **one** fallback: the generic family of its kind, which is what each platform resolves to anyway. A typeface going by two names gets one entry per name. The machine's own fonts are the exception: Local Font Access reports no kind, so they are written as a bare name. Names are quoted, since one starting with a digit is invalid CSS unquoted.

On desktop the drop-down reads the machine's fonts and dims those it lacks; a dimmed font stays clickable, and generic families never dim. A read still running shows a placeholder that redraws when it lands; with no API the group is absent. The local list runs to hundreds, so a **search box** filters every group; the editor menu has none and lists the curated fonts only.

### Emoji & Symbols

One button on **Insert · Symbols** opens a panel of about 2,140 entries in three sources, each split into groups, with one search box over the active source.

| Source | Entries (approx.) | Groups |
|---|---|---|
| **Emoji** | ~1,870 | Smileys & People, Animals & Nature, Food & Drink, Activity, Travel & Places, Objects, Symbols, Flags |
| **Kaomoji** | ~70 | Emotion, Animal, Behavior, People, Holiday, Food |
| **Symbols** | ~200 | Arrows, Math, Typographic, Currency, Enclosed, Dingbats |

Search matches an entry's name and keywords. Each source additionally keeps its own **Frequently used** group — per source, not global, so kaomoji don't get crowded out by emoji — which becomes the default group once anything has been picked. Usage counts live in settings and are pruned automatically; there is no UI for them.

Picking an entry inserts the character over the selection or at the caret, as one undo step. The panel stays open so several characters can be dropped in a row, and closes on Escape or an outside click, returning focus to the editor.

The character data ships with the plugin — emoji from `@emoji-mart/data`, kaomoji and symbols hand-kept in the repo — so the panel works offline. The button is available wherever the editor is in source mode, in every position including the Compact overflow menu, but is not registered in the command palette: its only job is to open the panel, so a palette entry would be a no-op.

---

## 6. Settings

| Section | Contents |
|---|---|
| **Toolbar** | Independent toggles for Top / Following / Fixed / Editor menu; Collapse the ribbon automatically (off); Single Line Ribbon (off) |
| **Pinned** | Open the Pinned manager to add commands, choose icons, create or rename groups, drag to reorder, move commands, and delete |
| **Table** | Keyboard navigation: Enter moves down a cell, Tab moves between cells, Tab at the right edge adds a column and Enter on the last row adds a row (on); pad cell width with spaces (on); sort by clicking a header in Reading view (on) |

Entry usage counts are stored with the settings but have no control: the Emoji & Symbols panel writes and prunes them automatically.

The Table options govern editing behavior and text output, not toolbar layout, so they don't conflict with the fixed-layout principle. Header-click sorting reorders the rendered rows only and never modifies the file; clicking the same header cycles ascending → descending → original order, and the state resets whenever the note is re-rendered. Every header carries an arrow so the feature is discoverable: two faint carets facing apart when unsorted, and the live direction highlighted on the sorted column. Turning the setting off removes the arrow with the behavior.

---

## 7. Look and Feel

- **Icons** — Obsidian's built-in Lucide set, with 3 custom SVGs where Lucide has no equivalent: delete row, delete column, and the placeholder drawn when a name resolves to nothing. Heading 1–6 are Lucide's own; the plugin icon ships with the release and is not plugin code.
- **Naming** — Word terminology, initial capitals, no `Toggle` prefix.
- **Styling** — colors and icon size follow the active Obsidian theme, so the toolbar scales with the user's global settings. Ribbon icons take a tint from that palette by group; large buttons use the accent color. Each tint is mixed toward black in light themes and white in dark ones, so icons keep 3:1 contrast against the ribbon in both.
- **Pressed state** — a button whose mode is on stays pressed until the mode ends, like the ¶ button in Word: Source mode, reading view, line numbers, readable line length, spellcheck, the sidebars and a pinned tab, alongside the modes the plugin owns itself.
- **Exception** — the 10 standard colors are fixed values, because they become document content rather than UI decoration and must not drift when the user changes theme.
- **Window ribbon** — the desktop tab row uses the title bar's own colors (`--titlebar-background` / `--titlebar-text-color`); the empty strip is the window-drag area in frameless windows, where the left icon ribbon is pushed down to clear it.

---

## 8. Out of Scope

- A rich-text editor or any proprietary format.
- A replacement for the command palette — the toolbar covers frequent actions only.
- Word features Markdown has no concept of: line spacing, margins, headers and footers, page numbers, shapes, charts.
- Features needing capabilities Obsidian doesn't expose: spell check, grammar check, thesaurus, translation.
- User-created commands — Pinned surfaces existing commands, it doesn't create new ones.
- Emoji shortcodes: no `:smile:` expansion, no autocomplete while typing; the panel inserts raw characters.
- Custom emoji sets, user-editable character lists.
- Reordering, hiding or showing the 211 built-in commands.
- Toolbar appearance customization: background or icon color pickers, theme variants.

---

## 9. Terminology

| Term | Meaning |
|---|---|
| **Position** | Where a toolbar renders: **Top**, **Following**, **Fixed**. Three independent toggles. |
| **Layout** | How a position renders: **Ribbon** (Top) or **Compact** (Following / Fixed). |
| **Tab · Group · Button** | Ribbon structure. A **drop-down** button holds several commands; a Compact **overflow menu** (`⋯`) holds the buttons that don't fit. |
| **Command** | An action the toolbar runs. **211 built-in commands** plus any **pinned command**. |
| **Section** | A heading, the text under it and every section nested in it, up to the next heading of the same or a higher level. Word's *section* is a section break, which Markdown has no equivalent of. |
| **Source · Group · Entry** | Emoji & Symbols panel structure: three sources (Emoji, Kaomoji, Symbols) → groups → entries. Picking an entry inserts a character. |
| **Word terminology** | Display names follow Microsoft Word (*Bold*, *Clear Formatting*), initial capitals, no `Toggle` prefix. |
| **Plugin icon** | The plugin's icon in Obsidian's left sidebar. "Ribbon" on its own always means the toolbar layout. |

---
