import {
  toFullwidthKana,
  toHalfwidthKana,
  toHiragana,
  toKatakana,
} from "./kana";
import { transformRanges, type Plan, type Range } from "./plan";

export type CaseMode =
  | "upper"
  | "lower"
  | "capitalize"
  | "toggle"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab"
  | "sentence"
  | "half"
  | "full"
  | "hiragana"
  | "katakana";

type JoinMode = "camel" | "pascal" | "snake" | "kebab";

const WORD = /\p{L}[\p{L}\p{M}\p{Nd}'’]*/gu;
const SENTENCE_START = /(^[^\S\n]*|[.!?。！？]\s*)([\p{Ll}])/gmu;
/** Fullwidth ASCII and halfwidth ASCII sit exactly 0xFEE0 codepoints apart. */
const WIDTH_OFFSET = 0xfee0;

/** Splits on separators and humps: `foo barBaz` -> `["foo", "bar", "Baz"]`. */
function splitWords(text: string): string[] {
  return text
    .replace(/(\p{Ll}|\p{Nd})(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{Nd}]+/u)
    .filter(Boolean);
}

function upperFirst(word: string): string {
  return word.charAt(0).toLocaleUpperCase("en-US") + word.slice(1);
}

function joinWords(words: readonly string[], mode: JoinMode): string {
  const lower = words.map((word) => word.toLocaleLowerCase("en-US"));
  switch (mode) {
    case "snake":
      return lower.join("_");
    case "kebab":
      return lower.join("-");
    case "camel":
      return lower.map((word, at) => (at ? upperFirst(word) : word)).join("");
    case "pascal":
      return lower.map((word) => upperFirst(word)).join("");
  }
}

function sentenceCase(text: string): string {
  return text
    .toLocaleLowerCase("en-US")
    .replace(
      SENTENCE_START,
      (_, lead: string, char: string) => lead + char.toLocaleUpperCase("en-US"),
    );
}

function convertWidth(text: string, mode: "half" | "full"): string {
  if (mode === "half")
    return toHalfwidthKana(
      text
        .replace(/[\uFF01-\uFF5E]/g, (char) =>
          String.fromCharCode(char.charCodeAt(0) - WIDTH_OFFSET),
        )
        .replace(/\u3000/g, " "),
    );
  return toFullwidthKana(
    text
      .replace(/[\u0021-\u007E]/g, (char) =>
        String.fromCharCode(char.charCodeAt(0) + WIDTH_OFFSET),
      )
      .replace(/ /g, "\u3000"),
  );
}

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case "upper":
      return text.toLocaleUpperCase("en-US");
    case "lower":
      return text.toLocaleLowerCase("en-US");
    case "capitalize":
      return text.replace(
        WORD,
        (word) =>
          word.charAt(0).toLocaleUpperCase("en-US") +
          word.slice(1).toLocaleLowerCase("en-US"),
      );
    case "toggle":
      return Array.from(text, (char) => {
        const upper = char.toLocaleUpperCase("en-US");
        return char === upper ? char.toLocaleLowerCase("en-US") : upper;
      }).join("");
    case "camel":
    case "pascal":
    case "snake":
    case "kebab":
      return joinWords(splitWords(text), mode);
    case "sentence":
      return sentenceCase(text);
    case "half":
    case "full":
      return convertWidth(text, mode);
    case "hiragana":
      return toHiragana(text);
    case "katakana":
      return toKatakana(text);
  }
}

export function changeCase(
  doc: string,
  ranges: readonly Range[],
  mode: CaseMode,
): Plan {
  return transformRanges(doc, ranges, (text) => convertCase(text, mode));
}
