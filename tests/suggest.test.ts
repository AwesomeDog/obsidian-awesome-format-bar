import { describe, expect, it } from "vitest";
import {
  closingFenceAt,
  LANGUAGES,
  languageSuggestions,
  languageTrigger,
} from "../src/model/languages";

function trigger(text: string, line: number, ch: number) {
  const lines = text.split("\n");
  return languageTrigger(line, ch, (at) => lines[at] ?? "");
}

describe("language trigger", () => {
  it("opens on a bare fence", () => {
    expect(trigger("```", 0, 3)).toEqual({
      start: { line: 0, ch: 3 },
      end: { line: 0, ch: 3 },
      query: "",
    });
  });

  it("reads the typed fragment as the query", () => {
    expect(trigger("```py", 0, 5)).toEqual({
      start: { line: 0, ch: 3 },
      end: { line: 0, ch: 5 },
      query: "py",
    });
  });

  it("covers the whole token when the caret sits inside it", () => {
    expect(trigger("```python", 0, 5)).toEqual({
      start: { line: 0, ch: 3 },
      end: { line: 0, ch: 9 },
      query: "py",
    });
    expect(trigger("```python title=demo", 0, 5)).toEqual({
      start: { line: 0, ch: 3 },
      end: { line: 0, ch: 9 },
      query: "py",
    });
  });

  it("accepts tildes, longer fences and up to three spaces of indent", () => {
    expect(trigger("~~~py", 0, 5)?.query).toBe("py");
    expect(trigger("````py", 0, 6)?.query).toBe("py");
    expect(trigger("   ```py", 0, 8)).toEqual({
      start: { line: 0, ch: 6 },
      end: { line: 0, ch: 8 },
      query: "py",
    });
  });

  it("stays quiet off an opening fence line", () => {
    expect(trigger("plain text", 0, 10)).toBeNull();
    expect(trigger("```python\nbody\n```", 1, 4)).toBeNull();
    expect(trigger("$$\nx = 1", 0, 2)).toBeNull();
    expect(trigger("```python\nbody\n```", 2, 3)).toBeNull();
  });

  it("knows a fence is closing an earlier block", () => {
    expect(trigger("```js\nbody\n```\n\n```py", 4, 5)?.query).toBe("py");
    expect(trigger("```js\nbody\n```py", 2, 5)).toBeNull();
  });
});

describe("language suggestions", () => {
  it("offers the whole list with an empty query", () => {
    expect(languageSuggestions("")).toHaveLength(LANGUAGES.length);
  });

  it("puts an exact alias match first and writes canonical ids", () => {
    expect(languageSuggestions("py")[0]?.id).toBe("python");
    expect(languageSuggestions("c++")[0]?.id).toBe("cpp");
    expect(languageSuggestions("yml")[0]?.id).toBe("yaml");
    expect(languageSuggestions("sh")[0]?.id).toBe("bash");
  });

  it("ranks prefix matches above substring matches", () => {
    const ids = languageSuggestions("java").map((choice) => choice.id);
    expect(ids[0]).toBe("java");
    expect(ids).toContain("javascript");
    expect(ids.indexOf("java")).toBeLessThan(ids.indexOf("javascript"));
  });

  it("returns nothing for an unknown query", () => {
    expect(languageSuggestions("zzzz-not-a-language")).toEqual([]);
  });
});

describe("closing fence", () => {
  it("finds a matching close and ignores a different fence", () => {
    const lines = ["```js", "body", "```"];
    const get = (at: number): string => lines[at] ?? "";
    expect(closingFenceAt(1, 2, "```", get)).toBe(true);
    expect(closingFenceAt(1, 2, "~~~", get)).toBe(false);
    expect(closingFenceAt(1, 1, "```", get)).toBe(false);
  });
});
