import {
  NO_CHANGE,
  offsetAtLine,
  order,
  type Change,
  type Plan,
  type Range,
} from "./plan";
import {
  blocksFor,
  CJK,
  fenceMask,
  insertBlock,
  Lines,
  removeLine,
  replaceBlock,
  type Block,
} from "./lines";
import {
  flattenOutline,
  moveOutline,
  outlineAt,
  parseOutline,
  sortOutline,
  type Outline,
} from "./outline";

export type ParagraphAlignment = "left" | "center" | "right" | "justify";

const PARAGRAPH_ALIGNMENT_OPEN =
  /^<div style="text-align:\s*(left|center|right|justify)">$/;

/** Wraps whole paragraphs in a `text-align` div; the same value un-wraps. */
export function toggleParagraphAlignment(
  doc: string,
  ranges: readonly Range[],
  align: ParagraphAlignment,
): Plan {
  const lines = new Lines(doc);
  const changes: Change[] = [];

  for (const [a, b] of blocksFor(lines, ranges, "paragraph")) {
    const open = PARAGRAPH_ALIGNMENT_OPEN.exec(lines.at(a).trim());
    const wrapped = open !== null && b > a && lines.at(b).trim() === "</div>";

    if (wrapped && open[1] === align) {
      // Adjacent lines share a newline; removing them separately overlaps.
      if (b > a + 1) {
        changes.push(removeLine(lines, a));
        changes.push(removeLine(lines, b));
      } else {
        changes.push({ from: lines.start(a), to: lines.end(b), text: "" });
      }
      continue;
    }
    if (wrapped) {
      changes.push({
        from: lines.start(a),
        to: lines.end(a),
        text: `<div style="text-align: ${align}">`,
      });
      continue;
    }
    changes.push({
      from: lines.start(a),
      to: lines.start(a),
      text: `<div style="text-align: ${align}">\n`,
    });
    changes.push({ from: lines.end(b), to: lines.end(b), text: "\n</div>" });
  }
  return { changes: order(changes) };
}

export function insertCallout(
  doc: string,
  ranges: readonly Range[],
  type: string,
): Plan {
  const lines = new Lines(doc);
  const changes: Change[] = [];
  let select: Range | undefined;

  const blocks = blocksFor(lines, ranges, "collapsed-paragraph");
  for (const [a, b] of blocks) {
    const source: string[] = [];
    for (let line = a; line <= b; line++) source.push(lines.at(line));
    const empty = source.every((text) => text.trim() === "");
    const body = empty ? ["> "] : source.map((text) => `> ${text}`);
    const text = [`> [!${type}]`, ...body].join("\n");
    changes.push(replaceBlock(lines, a, b, text));
    if (empty && blocks.length === 1) {
      const caret = lines.start(a) + text.length;
      select = { from: caret, to: caret };
    }
  }
  return select
    ? { changes: order(changes), select }
    : { changes: order(changes) };
}

/** Obsidian folds on `-`, stays open on `+`, and is static with no marker. */
const CALLOUT_HEAD = /^((?:>\s*)*\[![^\]]+\])([-+]?)/;
const QUOTE_LINE = /^>\s?/;

function calloutHeadAt(lines: Lines, line: number): number {
  for (let at = line; at >= 0; at--) {
    const text = lines.at(at);
    if (CALLOUT_HEAD.test(text)) return at;
    if (!QUOTE_LINE.test(text)) return -1;
  }
  return -1;
}

export function cycleCalloutFold(doc: string, ranges: readonly Range[]): Plan {
  const lines = new Lines(doc);
  const fenced = fenceMask(lines);
  const heads = new Set<number>();
  for (const [a, b] of blocksFor(lines, ranges)) {
    for (let line = a; line <= b; line++) {
      if (fenced[line]) continue;
      const head = calloutHeadAt(lines, line);
      if (head >= 0 && !fenced[head]) heads.add(head);
    }
  }
  const changes: Change[] = [];
  for (const line of heads) {
    const marker = CALLOUT_HEAD.exec(lines.at(line));
    if (!marker) continue;
    const from = lines.start(line) + (marker[1] ?? "").length;
    const mark = marker[2] ?? "";
    changes.push({
      from,
      to: from + mark.length,
      text: mark === "" ? "-" : mark === "-" ? "+" : "",
    });
  }
  return { changes: order(changes) };
}

const HEADING = /^(#{1,6})\s/;

/** A fenced `#` is code, not a heading, but it rides with the section above. */
function headingLevelOf(
  fenced: readonly boolean[],
): (text: string, line: number) => number | null {
  return (text, line) => {
    if (fenced[line]) return null;
    const marker = HEADING.exec(text);
    return marker ? (marker[1] ?? "").length : null;
  };
}

/** First heading through the last line of content; front matter excluded. */
function outlineRange(lines: Lines): [number, number] | null {
  const fenced = fenceMask(lines);
  let start = -1;
  let end = -1;
  for (let line = firstContentLine(lines); line < lines.count; line++) {
    const text = lines.at(line);
    if (fenced[line]) continue;
    if (HEADING.test(text)) {
      if (start < 0) start = line;
      end = line;
    } else if (text.trim() !== "" && start >= 0) end = line;
  }
  return start < 0 ? null : [start, end];
}

function headingText(section: Outline): string {
  return (section.lines[0] ?? "").replace(HEADING, "").trim();
}

function sectionsIn(lines: Lines, from: number, to: number): Outline[] {
  return parseOutline(lines, from, to, headingLevelOf(fenceMask(lines)));
}

export function sortHeadings(doc: string): Plan {
  const lines = new Lines(doc);
  const range = outlineRange(lines);
  if (!range) return NO_CHANGE;
  const [start, end] = range;
  const source = lines.slice(start, end);
  const result = flattenOutline(
    sortOutline(sectionsIn(lines, start, end), headingText),
  ).lines.join("\n");
  return result === source
    ? NO_CHANGE
    : { changes: [replaceBlock(lines, start, end, result)] };
}

/** The first heading, or -1: text above it is not part of the outline. */
function firstHeading(lines: Lines): number {
  return outlineRange(lines)?.[0] ?? -1;
}

export function moveSection(
  doc: string,
  ranges: readonly Range[],
  direction: -1 | 1,
): Plan {
  const lines = new Lines(doc);
  const range = ranges[0];
  if (!range) return NO_CHANGE;

  const start = firstHeading(lines);
  if (start < 0) return NO_CHANGE;
  const last = lines.count - 1;
  const roots = sectionsIn(lines, start, last);
  const cursorLine = lines.lineOf(range.from);
  const target = outlineAt(roots, cursorLine);
  if (!target) return NO_CHANGE;

  const moved = moveOutline(roots, target, direction);
  if (!moved) return NO_CHANGE;
  const result = moved.lines.join("\n");
  if (result === lines.slice(start, last)) return NO_CHANGE;

  const targetLine = moved.targetLine + (cursorLine - target.start);
  const caret = offsetAtLine(
    result.split("\n"),
    lines.start(start),
    targetLine,
    range.from - lines.start(cursorLine),
  );
  return {
    changes: [replaceBlock(lines, start, last, result)],
    select: { from: caret, to: caret },
  };
}

export function selectSection(doc: string, ranges: readonly Range[]): Plan {
  const lines = new Lines(doc);
  const range = ranges[0];
  if (!range) return NO_CHANGE;

  const start = firstHeading(lines);
  if (start < 0) return NO_CHANGE;
  const target = outlineAt(
    sectionsIn(lines, start, lines.count - 1),
    lines.lineOf(range.from),
  );
  if (!target) return NO_CHANGE;

  let end = target.end;
  while (end > target.start && lines.at(end).trim() === "") end--;
  return {
    changes: [],
    selections: [{ from: lines.start(target.start), to: lines.end(end) }],
  };
}

/** How to number the note's headings; `null` takes the numbers back off. */
export type HeadingNumbering = "outline" | "multilevel" | "roman" | null;

type NumberStyle = "1" | "a" | "i" | "A" | "I";

interface NumberingScheme {
  /** One style per level; a level past the end starts over from the first. */
  readonly styles: readonly NumberStyle[];
  readonly path: boolean;
  readonly separator: string;
}

const NUMBERING_SCHEMES: Readonly<
  Record<Exclude<HeadingNumbering, null>, NumberingScheme>
> = {
  outline: { styles: ["1"], path: true, separator: "." },
  multilevel: { styles: ["1", "a", "i"], path: false, separator: ")" },
  roman: { styles: ["I", "A", "1"], path: false, separator: "." },
};

const ROMAN_STEPS: readonly (readonly [number, string])[] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

function romanLetters(value: number): string {
  let out = "";
  let left = value;
  for (const [step, letters] of ROMAN_STEPS)
    while (left >= step) {
      out += letters;
      left -= step;
    }
  return out;
}

/** `1` is `a` and `27` is `aa`: Word carries on past `z` instead of stopping. */
function alphabetLetters(value: number, upper: boolean): string {
  let out = "";
  let left = value;
  while (left > 0) {
    out = String.fromCharCode((upper ? 65 : 97) + ((left - 1) % 26)) + out;
    left = Math.floor((left - 1) / 26);
  }
  return out;
}

function numberToken(style: NumberStyle, value: number): string {
  switch (style) {
    case "1":
      return String(value);
    case "a":
      return alphabetLetters(value, false);
    case "A":
      return alphabetLetters(value, true);
    case "i":
      return romanLetters(value).toLowerCase();
    case "I":
      return romanLetters(value);
  }
}

/** A number this plugin wrote: every scheme ends in `.` or `)`, so a bare number is not one. */
const NUMBERED_HEADING =
  /^(#{1,6})[ \t]+(?:[0-9]+(?:\.[0-9]+)*\.|[IVXLCDM]+\.|[A-Z]\.|[0-9]+\)|[ivxlcdm]+\)|[a-z]\))[ \t]+/;

function numberingText(
  scheme: NumberingScheme,
  counters: readonly number[],
): string {
  const style = (index: number) =>
    scheme.styles[index % scheme.styles.length] ?? "1";
  const tokens = scheme.path
    ? counters.map((value, index) => numberToken(style(index), value))
    : [
        numberToken(
          style(counters.length - 1),
          counters[counters.length - 1] ?? 1,
        ),
      ];
  return `${tokens.join(".")}${scheme.separator} `;
}

// The YAML front matter, both `---` included, or `null`. A blank line before the
// closing `---` means it was a rule all along, so neither counts.
function frontMatter(lines: Lines): Block | null {
  if (lines.count === 0 || lines.at(0).trim() !== "---") return null;
  for (let line = 1; line < lines.count; line++) {
    const text = lines.at(line).trim();
    if (text === "---") return [0, line];
    if (text === "") return null;
  }
  return null;
}

function firstContentLine(lines: Lines): number {
  const matter = frontMatter(lines);
  return matter ? matter[1] + 1 : 0;
}

export function numberHeadings(doc: string, scheme: HeadingNumbering): Plan {
  const lines = new Lines(doc);
  const changes: Change[] = [];
  const counters: number[] = [];
  const fenced = fenceMask(lines);

  for (let line = firstContentLine(lines); line < lines.count; line++) {
    const text = lines.at(line);
    const marker = fenced[line] ? null : HEADING.exec(text);
    if (!marker) continue;

    const level = (marker[1] ?? "").length;
    while (counters.length > level) counters.pop();
    if (counters.length < level) {
      // A level skipped on the way down counts as `1` at every step.
      while (counters.length < level) counters.push(1);
    } else {
      counters[level - 1] = (counters[level - 1] ?? 0) + 1;
    }

    const body = text.replace(NUMBERED_HEADING, "").replace(HEADING, "");
    const number =
      scheme === null ? "" : numberingText(NUMBERING_SCHEMES[scheme], counters);
    const next = `${marker[1]} ${number}${body.trim()}`;
    if (next !== text)
      changes.push({
        from: lines.start(line),
        to: lines.end(line),
        text: next,
      });
  }

  return changes.length === 0 ? NO_CHANGE : { changes: order(changes) };
}

function outlineEntries(sections: readonly Outline[], depth: number): string[] {
  return sections.flatMap((section) => {
    const text = headingText(section);
    const entry =
      text === "" ? [] : [`${"  ".repeat(depth)}- [[#${text}|${text}]]`];
    return [...entry, ...outlineEntries(section.children, depth + 1)];
  });
}

export function tableOfContents(
  doc: string,
  ranges: readonly Range[],
  title: string,
): Plan {
  const lines = new Lines(doc);
  const outline = outlineRange(lines);
  if (!outline) return NO_CHANGE;
  const [start, end] = outline;
  const entries = outlineEntries(sectionsIn(lines, start, end), 0);
  if (entries.length === 0) return NO_CHANGE;

  const blocks = blocksFor(lines, ranges, "paragraph");
  const block = blocks[blocks.length - 1];
  if (!block) return NO_CHANGE;
  const at = lines.end(block[1]);
  return {
    changes: [
      { from: at, to: at, text: `\n\n**${title}**\n\n${entries.join("\n")}` },
    ],
  };
}

export function insertBlockReference(
  doc: string,
  ranges: readonly Range[],
  id: string,
): Plan {
  const lines = new Lines(doc);
  const blocks = blocksFor(lines, ranges, "collapsed-paragraph");
  const block = blocks[blocks.length - 1];
  if (!block) return NO_CHANGE;
  const [, end] = block;
  const text = lines.at(end);
  if (/\s\^[\w-]+$/.test(text)) return NO_CHANGE;
  const at = lines.end(end);
  return {
    changes: [
      { from: at, to: at, text: `${text.trim() === "" ? "" : " "}^${id}` },
    ],
  };
}

// The float and the reduced line-height are what wrap the lines around the cap.
function dropCapStyle(character: string): string {
  // A full-width glyph reads far larger than a latin one at the same `em`.
  const size = CJK.test(character) ? "2.2em" : "3.4em";
  return `float:left;font-size:${size};line-height:.85;padding-right:.06em`;
}

const DROP_CAP_OPEN = /^<span style="float:left[^"]*">([^<]*)<\/span>/;

const DROPPABLE = /[\p{L}\p{N}]/u;

/** Markers a paragraph may wear; stripped before the search, so a cap behind one is still found. */
const BLOCK_PREFIX = /^(?:> ?(?:\[![\w-]+\]\s*)?|#{1,6}\s|[-*+]\s|\d+[.)]\s)+/;

export function isDropCapStyle(style: string): boolean {
  return /float:\s*left/.test(style);
}

interface DropCapTarget {
  readonly line: number;
  readonly at: number;
  readonly has: boolean;
}

function dropCapTargets(
  lines: Lines,
  fence: readonly boolean[],
  blocks: readonly Block[],
  frontmatter: Block | null,
): DropCapTarget[] {
  const out: DropCapTarget[] = [];
  for (const [a, b] of blocks) {
    if (frontmatter && a <= frontmatter[1]) continue;
    if (fence[a]) continue;
    // An aligned paragraph is wrapped in a div; its text starts below it.
    let line = a;
    if (PARAGRAPH_ALIGNMENT_OPEN.test(lines.at(line).trim()) && b > line)
      line++;
    const text = lines.at(line);
    const marked = (BLOCK_PREFIX.exec(text)?.[0] ?? "").length;
    const at = lines.start(line) + marked;
    const rest = text.slice(marked);
    if (DROP_CAP_OPEN.test(rest)) {
      out.push({ line, at, has: true });
      continue;
    }
    // Adding never starts on a heading, list item or quote; taking one off still does.
    if (marked > 0) continue;
    const character = Array.from(rest)[0];
    if (character === undefined || !DROPPABLE.test(character)) continue;
    out.push({ line, at, has: false });
  }
  return out;
}

export function toggleDropCap(doc: string, ranges: readonly Range[]): Plan {
  const lines = new Lines(doc);
  const targets = dropCapTargets(
    lines,
    fenceMask(lines),
    blocksFor(lines, ranges, "paragraph"),
    frontMatter(lines),
  );
  const first = targets[0];
  if (!first) return NO_CHANGE;

  // One direction for the whole selection: half on and half off is not a thing.
  const removing = first.has;
  const changes: Change[] = [];
  for (const target of targets) {
    if (target.has !== removing) continue;
    const rest = doc.slice(target.at, lines.end(target.line));
    if (removing) {
      const match = DROP_CAP_OPEN.exec(rest);
      if (!match) continue;
      changes.push({
        from: target.at,
        to: target.at + match[0].length,
        text: match[1] ?? "",
      });
      continue;
    }
    const character = Array.from(rest)[0] ?? "";
    changes.push({
      from: target.at,
      to: target.at + character.length,
      text: `<span style="${dropCapStyle(character)}">${character}</span>`,
    });
  }
  return { changes: order(changes) };
}

export type ChartKind =
  | "flowchart"
  | "sequence"
  | "class"
  | "state"
  | "er"
  | "journey"
  | "gantt"
  | "pie"
  | "quadrant"
  | "requirement"
  | "git-graph"
  | "mindmap"
  | "timeline"
  | "sankey"
  | "xychart"
  | "block"
  | "architecture"
  | "packet"
  | "kanban"
  | "radar"
  | "treemap"
  | "c4"
  | "ishikawa"
  | "venn"
  | "swimlane"
  | "agentflow"
  | "usecase"
  | "tree-view"
  | "railroad"
  | "cynefin"
  | "wardley"
  | "event-modeling";

/** Each kind starts as the smallest diagram that renders; `{date}` is today. */
const CHART_EXAMPLES: Readonly<Record<ChartKind, string>> = {
  flowchart: "flowchart LR\n  A --> B",
  sequence: "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi",
  class: "classDiagram\n  Animal <|-- Duck",
  state: "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Busy\n  Busy --> [*]",
  er: "erDiagram\n  CUSTOMER ||--o{ ORDER : places",
  journey: "journey\n  title A day\n  section Morning\n    Wake up: 5: Me",
  gantt: "gantt\n  title Project\n  section Phase\n  Task :a1, {date}, 7d",
  pie: 'pie\n  "First" : 40\n  "Second" : 60',
  quadrant: [
    "quadrantChart",
    "  title Reach and effort",
    "  x-axis Low reach --> High reach",
    "  y-axis Low effort --> High effort",
    "  quadrant-1 We should expand",
    "  quadrant-2 Need to promote",
    "  quadrant-3 Re-evaluate",
    "  quadrant-4 May be improved",
    '  "Item A": [0.9, 0.2]',
  ].join("\n"),
  requirement: [
    "requirementDiagram",
    "  requirement r {",
    "    id: 1",
    "    text: the test text.",
    "    risk: high",
    "    verifymethod: test",
    "  }",
  ].join("\n"),
  "git-graph": "gitGraph\n  commit\n  branch feature\n  commit",
  mindmap: "mindmap\n  root((Root))\n    A\n    B",
  timeline: "timeline\n  title History\n  2026 : Something happened",
  sankey: "sankey-beta\n  A, B, 10\n  A, C, 20",
  xychart: [
    "xychart-beta",
    "  x-axis [1, 2, 3]",
    "  y-axis 0 --> 10",
    "  bar [3, 6, 9]",
    "  line [2, 5, 8]",
  ].join("\n"),
  block: "block-beta\n  columns 2\n  a\n  b\n  c",
  architecture: [
    "architecture-beta",
    "  group api(cloud)[API]",
    "  service db(database)[Database] in api",
    "  service app(server)[App] in api",
    "  app:R -- L:db",
  ].join("\n"),
  packet: 'packet-beta\n  0-15: "Source Port"\n  16-31: "Destination Port"',
  kanban: "kanban\n  Todo\n    Task A\n  Done\n    Task B",
  // Mermaid radar grammar takes no newline before the brace.
  radar: [
    "radar-beta",
    "  axis A, B, C",
    '  curve c1["One"]{ 0.8, 0.6, 0.9 }',
    '  curve c2["Two"]{ 0.5, 0.9, 0.4 }',
  ].join("\n"),
  treemap: [
    "treemap-beta",
    '  "Section 1"',
    '    "Leaf 1": 12',
    '    "Leaf 2": 8',
    '  "Section 2"',
    '    "Leaf 3": 5',
  ].join("\n"),
  c4: [
    "C4Context",
    "  title System Context",
    '  Person(customer, "Customer")',
    '  System(system, "System")',
    '  Rel(customer, system, "Uses")',
  ].join("\n"),
  ishikawa: [
    "ishikawa-beta",
    "  Blurry Photo",
    "  Process",
    "    Out of focus",
    "    Shutter speed too slow",
    "  User",
    "    Shaky hands",
  ].join("\n"),
  venn: [
    "venn-beta",
    '  title "Team overlap"',
    "  set Frontend",
    "  set Backend",
    '  union Frontend,Backend["APIs"]',
  ].join("\n"),
  swimlane: [
    "swimlane-beta",
    "  subgraph Sales",
    "    lead[Qualify lead]",
    "  end",
    "  subgraph Finance",
    "    invoice[Raise invoice]",
    "  end",
    "  lead --> invoice",
  ].join("\n"),
  agentflow: [
    "agentflow-beta TB",
    '  flow review["Review"]',
    '    gather["Gather sources"]@{ shape: task }',
    '    draft["Write draft"]@{ shape: task }',
    "  end",
    "  gather --> draft",
  ].join("\n"),
  usecase: ["usecase-beta", "actor User", "Login", "User --> Login"].join("\n"),
  "tree-view": [
    "treeView-beta",
    '    "packages"',
    '        "mermaid"',
    '            "src"',
    '        "parser"',
  ].join("\n"),
  railroad: ["railroad-ebnf-beta", 'sign = "+" | "-" ;'].join("\n"),
  cynefin: [
    "cynefin-beta",
    "  title Cynefin Framework",
    "",
    "  complex",
    "  complicated",
    "  clear",
    "  chaotic",
  ].join("\n"),
  wardley: [
    "wardley-beta",
    "title Value Chain",
    "",
    "component Need [0.2, 0.8]",
    "component Platform [0.6, 0.3]",
    "",
    "Need -> Platform",
  ].join("\n"),
  "event-modeling": [
    "eventmodeling",
    "",
    "tf 01 ui CartUI",
    "tf 02 cmd AddItem",
    "tf 03 evt ItemAdded",
  ].join("\n"),
};

export function insertChartBlock(
  doc: string,
  ranges: readonly Range[],
  kind: ChartKind,
  today: string,
): Plan {
  const text =
    "```mermaid\n" + CHART_EXAMPLES[kind].replace("{date}", today) + "\n```";
  // Inside the block, at the end of its last line: the fence is not for typing.
  return insertBlock(doc, ranges, text, text.length - "\n```".length);
}
