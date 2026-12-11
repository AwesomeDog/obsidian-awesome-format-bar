import type { EditorSuggestTriggerInfo } from "obsidian";

/** Canonical ids follow Prism's component names, what Reading view renders. */
export interface LanguageChoice {
  readonly name: string;
  readonly id: string;
  readonly aliases?: readonly string[];
}

export const LANGUAGES: readonly LanguageChoice[] = [
  { name: "JavaScript", id: "javascript", aliases: ["js", "jsx"] },
  { name: "TypeScript", id: "typescript", aliases: ["ts", "tsx"] },
  { name: "Python", id: "python", aliases: ["py"] },
  { name: "Java", id: "java" },
  { name: "C", id: "c" },
  { name: "C++", id: "cpp", aliases: ["c++"] },
  { name: "C#", id: "csharp", aliases: ["c#", "cs"] },
  { name: "Go", id: "go" },
  { name: "Rust", id: "rust", aliases: ["rs"] },
  { name: "Ruby", id: "ruby", aliases: ["rb"] },
  { name: "PHP", id: "php" },
  { name: "Swift", id: "swift" },
  { name: "Kotlin", id: "kotlin", aliases: ["kt"] },
  { name: "Scala", id: "scala" },
  { name: "Dart", id: "dart" },
  { name: "Lua", id: "lua" },
  { name: "R", id: "r" },
  { name: "MATLAB", id: "matlab" },
  { name: "Bash", id: "bash", aliases: ["sh", "shell"] },
  { name: "PowerShell", id: "powershell", aliases: ["ps1"] },
  { name: "SQL", id: "sql" },
  { name: "HTML", id: "html" },
  { name: "CSS", id: "css" },
  { name: "SCSS", id: "scss", aliases: ["sass"] },
  { name: "Less", id: "less" },
  { name: "JSON", id: "json" },
  { name: "YAML", id: "yaml", aliases: ["yml"] },
  { name: "TOML", id: "toml" },
  { name: "XML", id: "xml", aliases: ["svg"] },
  { name: "Markdown", id: "markdown", aliases: ["md"] },
  { name: "Diff", id: "diff" },
  { name: "Dockerfile", id: "dockerfile", aliases: ["docker"] },
  { name: "Nginx", id: "nginx" },
  { name: "Makefile", id: "makefile" },
  { name: "CMake", id: "cmake" },
  { name: "GraphQL", id: "graphql", aliases: ["gql"] },
  { name: "Protocol Buffers", id: "protobuf", aliases: ["proto"] },
  { name: "LaTeX", id: "latex", aliases: ["tex"] },
  { name: "Objective-C", id: "objectivec" },
  { name: "Perl", id: "perl" },
  { name: "Haskell", id: "haskell", aliases: ["hs"] },
  { name: "Elixir", id: "elixir" },
  { name: "Erlang", id: "erlang" },
  { name: "Clojure", id: "clojure" },
  { name: "F#", id: "fsharp" },
  { name: "Groovy", id: "groovy" },
  { name: "Solidity", id: "solidity" },
  { name: "WebAssembly", id: "wasm" },
  { name: "INI", id: "ini" },
  { name: "CSV", id: "csv" },
  { name: "Git", id: "git" },
  { name: "HTTP", id: "http" },
  { name: "Vue", id: "vue" },
  { name: "Regular Expression", id: "regex" },
  { name: "Plain Text", id: "plaintext", aliases: ["text", "txt"] },
  { name: "Mermaid", id: "mermaid" },
  { name: "Math", id: "math" },
  { name: "Dataview", id: "dataview" },
];

/** Prefix beats substring; an alias match still inserts the canonical id. */
export function languageSuggestions(query: string): LanguageChoice[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [...LANGUAGES];
  const exact: LanguageChoice[] = [];
  const prefix: LanguageChoice[] = [];
  const partial: LanguageChoice[] = [];
  for (const choice of LANGUAGES) {
    const names = [choice.name, choice.id, ...(choice.aliases ?? [])].map(
      (name) => name.toLowerCase(),
    );
    if (names.includes(needle)) exact.push(choice);
    else if (names.some((name) => name.startsWith(needle))) prefix.push(choice);
    else if (names.some((name) => name.includes(needle))) partial.push(choice);
  }
  return [...exact, ...prefix, ...partial];
}

/** Same fence shapes as `editor-ops/lines`; a local regex keeps onTrigger cheap. */
export const FENCE = /^\s*(`{3,}|~{3,}|\${2,})/;
const OPENING = /^( {0,3})(`{3,}|~{3,})([^\s`~]*)$/;

/** Parity from the top: a fence before this line means this one closes it. */
function fenceOpenBefore(
  line: number,
  getLine: (line: number) => string,
): boolean {
  let open = "";
  for (let at = 0; at < line; at++) {
    const text = getLine(at);
    const marker = FENCE.exec(text)?.[1] ?? "";
    if (marker === "") continue;
    if (open === "") {
      if (marker[0] === "$" && (text.match(/\$\$/g) ?? []).length % 2 === 0)
        continue;
      open = marker;
    } else if (marker[0] === open[0] && marker.length >= open.length) {
      open = "";
    }
  }
  return open !== "";
}

export function languageTrigger(
  line: number,
  ch: number,
  getLine: (line: number) => string,
): EditorSuggestTriggerInfo | null {
  const text = getLine(line);
  const match = OPENING.exec(text.slice(0, ch));
  if (!match) return null;
  if (fenceOpenBefore(line, getLine)) return null;
  const query = match[3] ?? "";
  let endCh = ch;
  // The token runs past the caret, so picking replaces the whole word.
  while (endCh < text.length && !/\s/.test(text[endCh] ?? "")) {
    if (match[2]?.[0] === "`" && text[endCh] === "`") break;
    endCh++;
  }
  return {
    start: { line, ch: ch - query.length },
    end: { line, ch: endCh },
    query,
  };
}

/** Only the matching close fence counts, so a different block stays open. */
export function closingFenceAt(
  fromLine: number,
  lastLine: number,
  fence: string,
  getLine: (line: number) => string,
): boolean {
  for (let at = fromLine; at <= lastLine; at++) {
    const marker = FENCE.exec(getLine(at))?.[1] ?? "";
    if (
      marker !== "" &&
      marker[0] === fence[0] &&
      marker.length >= fence.length
    )
      return true;
  }
  return false;
}
