import { describe, expect, it } from "vitest";
import { applyChanges, type Plan } from "../src/editor-ops/plan";
import {
  alignColumn,
  deleteColumn,
  deleteRow,
  deleteTable,
  duplicateColumn,
  duplicateRow,
  emptyTable,
  formatAllTables,
  formatTable,
  insertCellBreak,
  insertColumnLeft,
  insertTableBlock,
  isTableLine,
  insertColumnRight,
  insertRowAbove,
  insertRowBelow,
  moveColumn,
  parseTableSize,
  planTableEnter,
  planTableTab,
  moveRow,
  removeDuplicateRows,
  renderTable,
  sortRows,
  tableAt,
  transposeTable,
  type ColumnAlignment,
  type TableFormat,
} from "../src/editor-ops/table";
import {
  delimitedFromTable,
  jsonFromTable,
  tableFromDelimited,
  tableToText,
} from "../src/editor-ops/tsv";

const PADDED: TableFormat = { padWidth: true };
const TIGHT: TableFormat = { padWidth: false };

/** `^` marks the caret. Tables own every `|`, so a plain marker is not an option. */
function caret(input: string): { doc: string; offset: number } {
  const at = input.indexOf("^");
  return { doc: input.replace("^", ""), offset: at < 0 ? 0 : at };
}

function run(input: string, fn: (doc: string, at: number) => Plan): string {
  const { doc, offset } = caret(input);
  return applyChanges(doc, fn(doc, offset).changes);
}

function dedupe(input: string): { text: string; removed: number | null } {
  const { doc, offset } = caret(input);
  const { plan, removed } = removeDuplicateRows(doc, offset, TIGHT);
  return { text: applyChanges(doc, plan.changes), removed };
}

describe("formatTable", () => {
  it("pads every cell to the widest one in its column", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|", (doc, at) => formatTable(doc, at, PADDED)),
    ).toBe(["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"));
  });

  it("writes a fixed three-dash rule when padding is off", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|", (doc, at) => formatTable(doc, at, TIGHT)),
    ).toBe(["| a | b |", "| --- | --- |", "| c | d |"].join("\n"));
  });

  it("accepts a table without outer pipes", () => {
    expect(
      run("a | b\n--|--\nc^ | d", (doc, at) => formatTable(doc, at, PADDED)),
    ).toBe(["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"));
  });

  it("pads short rows out to the widest row", () => {
    expect(
      run("|a|b|c|\n|-|-|-|\n|1^|", (doc, at) => formatTable(doc, at, PADDED)),
    ).toBe(
      [
        "| a   | b   | c   |",
        "| --- | --- | --- |",
        "| 1   |     |     |",
      ].join("\n"),
    );
  });

  it("keeps an escaped pipe escaped and counts it as two characters", () => {
    expect(
      run("|x|y|\n|-|-|\n|a\\|^b|c|", (doc, at) =>
        formatTable(doc, at, PADDED),
      ),
    ).toBe(["| x    | y   |", "| ---- | --- |", "| a\\|b | c   |"].join("\n"));
  });

  it("keeps the alignment of every column", () => {
    expect(
      run("|a|b|\n|-|:-:|\n|c^|d|", (doc, at) => formatTable(doc, at, PADDED)),
    ).toBe(["| a   | b   |", "| --- | :-: |", "| c   | d   |"].join("\n"));
  });

  it("pads CJK by display width, so the pipes line up", () => {
    expect(
      run("|中文|a|\n|-|-|\n|^b|c|", (doc, at) => formatTable(doc, at, PADDED)),
    ).toBe(["| 中文 | a   |", "| ---- | --- |", "| b    | c   |"].join("\n"));
  });

  it("does nothing outside a table", () => {
    const doc = "just text\nand|more^";
    expect(applyChanges(doc, formatTable(doc, 12, PADDED).changes)).toBe(doc);
  });

  it("ignores the size pipe of an embed below the table", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|\n![[a.png|100]]", (doc, at) =>
        formatTable(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "| c   | d   |",
        "![[a.png|100]]",
      ].join("\n"),
    );
  });

  it("ignores pipes inside a fenced code block", () => {
    const fenced = ["```sh", "|a|b|", "|-|-|", "|^c|d|", "```"].join("\n");
    expect(run(fenced, (doc, at) => formatTable(doc, at, PADDED))).toBe(
      fenced.replace("^", ""),
    );
  });

  it("does not leave a one-line $$ block open", () => {
    const doc = ["$$ a + b = c $$", "", "|a|b|", "|-|-|", "|^c|d|"].join("\n");
    expect(run(doc, (text, at) => formatTable(text, at, PADDED))).toBe(
      [
        "$$ a + b = c $$",
        "",
        "| a   | b   |",
        "| --- | --- |",
        "| c   | d   |",
      ].join("\n"),
    );
  });

  it("keeps the indentation of a table nested in a list item", () => {
    const doc = ["- item", "  |a|b|", "  |-|-|", "  |^c|d|"].join("\n");
    expect(run(doc, (text, at) => formatTable(text, at, PADDED))).toBe(
      ["- item", "  | a   | b   |", "  | --- | --- |", "  | c   | d   |"].join(
        "\n",
      ),
    );
  });
});

describe("formatAllTables", () => {
  it("formats every table in the document", () => {
    const doc = "|a|b|\n|-|-|\n\nc\n\n|c|d|\n|-|-|";
    expect(applyChanges(doc, formatAllTables(doc, PADDED).changes)).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "",
        "c",
        "",
        "| c   | d   |",
        "| --- | --- |",
      ].join("\n"),
    );
  });

  it("skips fences and formats the tables around them", () => {
    const doc = ["```", "|a|b|", "|-|-|", "```", "", "|c|d|", "|-|-|"].join(
      "\n",
    );
    expect(applyChanges(doc, formatAllTables(doc, PADDED).changes)).toBe(
      [
        "```",
        "|a|b|",
        "|-|-|",
        "```",
        "",
        "| c   | d   |",
        "| --- | --- |",
      ].join("\n"),
    );
  });
});

describe("insertRowAbove", () => {
  it("inserts above the row holding the caret", () => {
    expect(
      run("|a|b|\n|-|-|\n|c|d|\n|e^|f|", (doc, at) =>
        insertRowAbove(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "| c   | d   |",
        "|     |     |",
        "| e   | f   |",
      ].join("\n"),
    );
  });

  it("leaves the caret at the start of the new row", () => {
    const { doc, offset } = caret("|a|b|\n|-|-|\n|^c|d|\n|e|f|");
    const plan = insertRowAbove(doc, offset, PADDED);
    expect(applyChanges(doc, plan.changes)).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "|     |     |",
        "| c   | d   |",
        "| e   | f   |",
      ].join("\n"),
    );
    expect(plan.select).toEqual({ from: 30, to: 30 });
  });
});

describe("insertRowBelow", () => {
  it("inserts below the row holding the caret", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|\n|e|f|", (doc, at) =>
        insertRowBelow(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "| c   | d   |",
        "|     |     |",
        "| e   | f   |",
      ].join("\n"),
    );
  });

  it("appends after the last row", () => {
    expect(
      run("|a|b|\n|-|-|\n|c|d|\n|e^|f|", (doc, at) =>
        insertRowBelow(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "| c   | d   |",
        "| e   | f   |",
        "|     |     |",
      ].join("\n"),
    );
  });
});

describe("insertColumnLeft", () => {
  it("inserts to the left of the column holding the caret", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|", (doc, at) =>
        insertColumnLeft(doc, at, PADDED),
      ),
    ).toBe(
      [
        "|     | a   | b   |",
        "| --- | --- | --- |",
        "|     | c   | d   |",
      ].join("\n"),
    );
  });
});

describe("insertColumnRight", () => {
  it("inserts to the right of the column holding the caret", () => {
    expect(
      run("|a^|b|\n|-|-|\n|c|d|", (doc, at) =>
        insertColumnRight(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   |     | b   |",
        "| --- | --- | --- |",
        "| c   |     | d   |",
      ].join("\n"),
    );
  });

  it("appends after the last column", () => {
    expect(
      run("|a|b^|\n|-|-|\n|c|d|", (doc, at) =>
        insertColumnRight(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | b   |     |",
        "| --- | --- | --- |",
        "| c   | d   |     |",
      ].join("\n"),
    );
  });
});

describe("tableAt", () => {
  it("starts at the real header when a stray pipe line precedes it", () => {
    const { doc, offset } = caret("|x|\n|a|b|\n|-|-|\n|c^|d|");
    expect(tableAt(doc, offset)?.start).toBe(1);
    expect(tableAt(doc, offset)?.rows[0]).toEqual(["a", "b"]);
  });

  it("finds no table without a delimiter under a header", () => {
    const { doc, offset } = caret("|a|b|\n|c^|d|");
    expect(tableAt(doc, offset)).toBeNull();
  });
});

describe("duplicateRow", () => {
  it("copies the row below itself", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|\n|e|f|", (doc, at) =>
        duplicateRow(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | b   |",
        "| --- | --- |",
        "| c   | d   |",
        "| c   | d   |",
        "| e   | f   |",
      ].join("\n"),
    );
  });

  it("copies the header into the first body row", () => {
    expect(
      run("|^a|b|\n|-|-|\n|c|d|", (doc, at) => duplicateRow(doc, at, PADDED)),
    ).toBe(
      ["| a   | b   |", "| --- | --- |", "| a   | b   |", "| c   | d   |"].join(
        "\n",
      ),
    );
  });

  it("leaves the caret in the same column of the new row", () => {
    const { doc, offset } = caret("|a|b|\n|-|-|\n|c^|d|\n|e|f|");
    expect(duplicateRow(doc, offset, PADDED).select).toEqual({
      from: 44,
      to: 44,
    });
  });

  it("edits the table below a stray pipe line", () => {
    expect(
      run("|x|\n|a|b|\n|-|-|\n|c^|d|", (doc, at) =>
        duplicateRow(doc, at, TIGHT),
      ),
    ).toBe(
      ["|x|", "| a | b |", "| --- | --- |", "| c | d |", "| c | d |"].join(
        "\n",
      ),
    );
  });

  it("does nothing outside a table", () => {
    expect(
      run("before\nafter^", (doc, at) => duplicateRow(doc, at, TIGHT)),
    ).toBe("before\nafter");
  });
});

describe("duplicateColumn", () => {
  it("copies the column to its right with its alignment", () => {
    expect(
      run("|a|b|\n|:---|---:|\n|c^|d|", (doc, at) =>
        duplicateColumn(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| a   | a   | b   |",
        "| :-- | :-- | --: |",
        "| c   | c   | d   |",
      ].join("\n"),
    );
  });

  it("leaves the caret in the same row of the new column", () => {
    const { doc, offset } = caret("|a|b|\n|:---|---:|\n|c^|d|");
    expect(duplicateColumn(doc, offset, PADDED).select).toEqual({
      from: 48,
      to: 48,
    });
  });

  it("does nothing outside a table", () => {
    expect(
      run("before\nafter^", (doc, at) => duplicateColumn(doc, at, TIGHT)),
    ).toBe("before\nafter");
  });
});

describe("deleteRow", () => {
  it("removes the row holding the caret", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|", (doc, at) => deleteRow(doc, at, PADDED)),
    ).toBe(["| a   | b   |", "| --- | --- |"].join("\n"));
  });

  it("removes the whole table when only the header is left", () => {
    expect(
      run("before\n|a|\n|^-|\nafter", (doc, at) => deleteRow(doc, at, PADDED)),
    ).toBe("before\nafter");
  });
});

describe("deleteColumn", () => {
  it("removes the column holding the caret", () => {
    expect(
      run("|a|b|\n|-|-|\n|c^|d|", (doc, at) => deleteColumn(doc, at, PADDED)),
    ).toBe(["| b   |", "| --- |", "| d   |"].join("\n"));
  });

  it("empties the table rather than deleting it when one column is left", () => {
    expect(
      run("before\n|^a|\n|-|\n|b|\nafter", (doc, at) =>
        deleteColumn(doc, at, PADDED),
      ),
    ).toBe(["before", "|     |", "| --- |", "|     |", "after"].join("\n"));
  });
});

describe("deleteTable", () => {
  it("removes the whole table", () => {
    expect(
      run("before\n|a|b|\n|-|-|\n|c^|d|\nafter", (doc, at) =>
        deleteTable(doc, at),
      ),
    ).toBe("before\nafter");
  });

  it("takes the newline above when the table ends the file", () => {
    expect(run("before\n|a|\n|^-|", (doc, at) => deleteTable(doc, at))).toBe(
      "before",
    );
  });

  it("leaves a note with no table alone", () => {
    expect(run("just text^", (doc, at) => deleteTable(doc, at))).toBe(
      "just text",
    );
  });
});

describe("moveRow", () => {
  const table = "|a|b|\n|-|-|\n|c|d|\n|e|f|";

  it("swaps with the row above", () => {
    expect(
      run("|a|b|\n|-|-|\n|c|d|\n|e^|f|", (doc, at) =>
        moveRow(doc, at, PADDED, -1),
      ),
    ).toBe(
      ["| a   | b   |", "| --- | --- |", "| e   | f   |", "| c   | d   |"].join(
        "\n",
      ),
    );
  });

  it("swaps the first body row with the header", () => {
    expect(
      run("|a|b|\n|-|-|\n|^c|d|\n|e|f|", (doc, at) =>
        moveRow(doc, at, PADDED, -1),
      ),
    ).toBe(
      ["| c   | d   |", "| --- | --- |", "| a   | b   |", "| e   | f   |"].join(
        "\n",
      ),
    );
  });

  it("swaps with the row below", () => {
    expect(
      run("|a|b|\n|-|-|\n|^c|d|\n|e|f|", (doc, at) =>
        moveRow(doc, at, PADDED, 1),
      ),
    ).toBe(
      ["| a   | b   |", "| --- | --- |", "| e   | f   |", "| c   | d   |"].join(
        "\n",
      ),
    );
  });

  it("does nothing at either end", () => {
    expect(applyChanges(table, moveRow(table, 1, PADDED, -1).changes)).toBe(
      table,
    );
    expect(applyChanges(table, moveRow(table, 22, PADDED, 1).changes)).toBe(
      table,
    );
  });
});

describe("moveColumn", () => {
  it("swaps with the column to the right", () => {
    expect(
      run("|^a|b|\n|-|-|\n|c|d|", (doc, at) => moveColumn(doc, at, PADDED, 1)),
    ).toBe(["| b   | a   |", "| --- | --- |", "| d   | c   |"].join("\n"));
  });
});

describe("alignColumn", () => {
  const table = "|a|b|\n|-|-|\n|c^|d|";

  /** `[`…`]` marks the selection, `^` the caret. */
  function alignSelection(input: string, value: ColumnAlignment): string {
    let doc = "";
    let from = 0;
    let to = 0;
    let at = 0;
    for (const char of input) {
      if (char === "^") at = doc.length;
      else if (char === "[") from = doc.length;
      else if (char === "]") to = doc.length;
      else doc += char;
    }
    const plan = alignColumn(doc, at, PADDED, value, [{ from, to }]);
    return applyChanges(doc, plan.changes);
  }

  it("writes each of the three alignments", () => {
    expect(run(table, (doc, at) => alignColumn(doc, at, PADDED, "left"))).toBe(
      ["| a   | b   |", "| :-- | --- |", "| c   | d   |"].join("\n"),
    );
    expect(
      run(table, (doc, at) => alignColumn(doc, at, PADDED, "center")),
    ).toBe(["| a   | b   |", "| :-: | --- |", "| c   | d   |"].join("\n"));
    expect(run(table, (doc, at) => alignColumn(doc, at, PADDED, "right"))).toBe(
      ["| a   | b   |", "| --: | --- |", "| c   | d   |"].join("\n"),
    );
  });

  it("aligns one column when the selection stays inside a cell", () => {
    expect(alignSelection("|a|b|c|\n|-|-|-|\n|^[1]|2|3|", "left")).toBe(
      [
        "| a   | b   | c   |",
        "| :-- | --- | --- |",
        "| 1   | 2   | 3   |",
      ].join("\n"),
    );
  });

  it("aligns every column the selection spans", () => {
    expect(alignSelection("|a|b|c|\n|-|-|-|\n|^[1|2]|3|", "left")).toBe(
      [
        "| a   | b   | c   |",
        "| :-- | :-- | --- |",
        "| 1   | 2   | 3   |",
      ].join("\n"),
    );
  });

  // A selection is linear, so it covers what lies between its ends.
  it("aligns every column the selection touches on any of its rows", () => {
    expect(
      alignSelection("|a|b|c|\n|-|-|-|\n|^[1|2|3|\n|4|5]|6|", "left"),
    ).toBe(
      [
        "| a   | b   | c   |",
        "| :-- | :-- | :-- |",
        "| 1   | 2   | 3   |",
        "| 4   | 5   | 6   |",
      ].join("\n"),
    );
  });

  it("stops at the row a whole-row selection ends on", () => {
    expect(alignSelection("|a|b|\n|-|-|\n|^[1|2|\n]|3|4|", "left")).toBe(
      ["| a   | b   |", "| :-- | :-- |", "| 1   | 2   |", "| 3   | 4   |"].join(
        "\n",
      ),
    );
  });

  it("aligns the columns of every selection", () => {
    const doc = "|a|b|c|\n|-|-|-|\n|1|2|3|";
    const plan = alignColumn(doc, 17, PADDED, "left", [
      { from: 17, to: 18 },
      { from: 22, to: 23 },
    ]);
    expect(applyChanges(doc, plan.changes)).toBe(
      [
        "| a   | b   | c   |",
        "| :-- | --- | :-- |",
        "| 1   | 2   | 3   |",
      ].join("\n"),
    );
  });
});

describe("sortRows", () => {
  const table = "|n|v|\n|-|-|\n|b|2|\n|^a|1|";

  it("sorts the body by the column holding the caret, header untouched", () => {
    expect(run(table, (doc, at) => sortRows(doc, at, PADDED, false))).toBe(
      ["| n   | v   |", "| --- | --- |", "| a   | 1   |", "| b   | 2   |"].join(
        "\n",
      ),
    );
    expect(run(table, (doc, at) => sortRows(doc, at, PADDED, true))).toBe(
      ["| n   | v   |", "| --- | --- |", "| b   | 2   |", "| a   | 1   |"].join(
        "\n",
      ),
    );
  });

  it("sorts numbers numerically, not lexically", () => {
    expect(
      run("|n|\n|-|\n|10|\n|^9|\n|1|", (doc, at) =>
        sortRows(doc, at, TIGHT, false),
      ),
    ).toBe(["| n |", "| --- |", "| 1 |", "| 9 |", "| 10 |"].join("\n"));
  });

  it("sorts Chinese by pinyin rather than by code point", () => {
    expect(
      run("|n|\n|-|\n|王五|\n|^阿明|\n|李四|", (doc, at) =>
        sortRows(doc, at, TIGHT, false),
      ),
    ).toBe(["| n |", "| --- |", "| 阿明 |", "| 李四 |", "| 王五 |"].join("\n"));
  });

  it("reads a money column as amounts, separator included", () => {
    expect(
      run("|v|\n|-|\n|¥900|\n|^¥1,200|\n|¥80|", (doc, at) =>
        sortRows(doc, at, TIGHT, false),
      ),
    ).toBe(
      ["| v |", "| --- |", "| ¥80 |", "| ¥900 |", "| ¥1,200 |"].join("\n"),
    );
  });

  it("reads decimals, signs and percentages as numbers", () => {
    expect(
      run("|v|\n|-|\n|1.5|\n|^1.10|\n|-2|\n|87%|", (doc, at) =>
        sortRows(doc, at, TIGHT, false),
      ),
    ).toBe(
      ["| v |", "| --- |", "| -2 |", "| 1.10 |", "| 1.5 |", "| 87% |"].join(
        "\n",
      ),
    );
  });

  it("treats the column as text once one cell is not a number", () => {
    expect(
      run("|v|\n|-|\n|1.5|\n|^1.10|\n|x|", (doc, at) =>
        sortRows(doc, at, TIGHT, false),
      ),
    ).toBe(["| v |", "| --- |", "| 1.5 |", "| 1.10 |", "| x |"].join("\n"));
  });
});

describe("removeDuplicateRows", () => {
  it("keeps the first row of a kind and drops later copies", () => {
    const { text, removed } = dedupe("|a|b|\n|-|-|\n|1|x|\n|^2|y|\n|1|x|");
    expect(text).toBe(
      ["| a | b |", "| --- | --- |", "| 1 | x |", "| 2 | y |"].join("\n"),
    );
    expect(removed).toBe(1);
  });

  it("drops copies anywhere in the body, not just adjacent ones", () => {
    const { text, removed } = dedupe("|a|\n|-|\n|^1|\n|2|\n|1|\n|2|\n|1|");
    expect(text).toBe(["| a |", "| --- |", "| 1 |", "| 2 |"].join("\n"));
    expect(removed).toBe(3);
  });

  it("reads a row as a whole: one cell apart and both stay", () => {
    const { text, removed } = dedupe("|a|b|\n|-|-|\n|^1|x|\n|1|y|");
    expect(text).toBe("|a|b|\n|-|-|\n|1|x|\n|1|y|");
    expect(removed).toBe(0);
  });

  it("never counts the header as the first of a kind", () => {
    const { text, removed } = dedupe("|a|b|\n|-|-|\n|^a|b|\n|a|b|");
    expect(text).toBe(["| a | b |", "| --- | --- |", "| a | b |"].join("\n"));
    expect(removed).toBe(1);
  });

  it("changes nothing when no row repeats", () => {
    const { text, removed } = dedupe("|a|\n|-|\n|^1|\n|2|");
    expect(text).toBe("|a|\n|-|\n|1|\n|2|");
    expect(removed).toBe(0);
  });

  it("does nothing outside a table", () => {
    const { text, removed } = dedupe("plain prose\n^no table here");
    expect(text).toBe("plain prose\nno table here");
    expect(removed).toBeNull();
  });
});

describe("planTableEnter", () => {
  it("moves to the cell below", () => {
    const { doc, offset } = caret("|a|b|\n|^-|-|\n|c|d|");
    const plan = planTableEnter(doc, offset, PADDED);
    expect(applyChanges(doc, plan?.changes ?? [])).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"),
    );
    expect(plan?.select).toEqual({ from: 30, to: 30 });
  });

  it("adds a row at the bottom and lands in it", () => {
    const { doc, offset } = caret("|a|b|\n|-|-|\n|^c|d|");
    const plan = planTableEnter(doc, offset, PADDED);
    expect(applyChanges(doc, plan?.changes ?? [])).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |", "|     |     |"].join(
        "\n",
      ),
    );
    expect(plan?.select).toEqual({ from: 44, to: 44 });
  });

  it("returns null outside a table so the newline goes through", () => {
    expect(planTableEnter("plain^ text", 5, PADDED)).toBeNull();
  });
});

describe("planTableTab", () => {
  it("moves to the next cell and selects its content", () => {
    const { doc, offset } = caret("|a|b|\n|-|-|\n|c^|d|");
    const plan = planTableTab(doc, offset, PADDED, false);
    const next = applyChanges(doc, plan?.changes ?? []);
    expect(next).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"),
    );
    expect(plan?.select).toEqual({ from: 36, to: 37 });
  });

  it("moves backward across the first body cell", () => {
    const { doc, offset } = caret("|a^|b|\n|-|-|\n|c|d|");
    const plan = planTableTab(doc, offset, PADDED, true);
    expect(applyChanges(doc, plan?.changes ?? [])).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"),
    );
    expect(plan?.select).toEqual({ from: 2, to: 3 });
  });

  it("adds a column at the right edge", () => {
    const { doc, offset } = caret("|a|b^|\n|-|-|\n|c|d|");
    const plan = planTableTab(doc, offset, PADDED, false);
    expect(applyChanges(doc, plan?.changes ?? [])).toBe(
      [
        "| a   | b   |     |",
        "| --- | --- | --- |",
        "| c   | d   |     |",
      ].join("\n"),
    );
    expect(plan?.select).toEqual({ from: 14, to: 14 });
  });

  it("returns null outside a table", () => {
    expect(planTableTab("plain^ text", 5, PADDED, false)).toBeNull();
  });
});

describe("transposeTable", () => {
  it("transposes header and body while regenerating alignment", () => {
    expect(
      run("|A|B|\n|---|:--:|\n|1|2|\n|3^|4|", (doc, at) =>
        transposeTable(doc, at, PADDED),
      ),
    ).toBe(
      [
        "| A   | 1   | 3   |",
        "| --- | --- | --- |",
        "| B   | 2   | 4   |",
      ].join("\n"),
    );
  });

  it("pads short rows before transposing", () => {
    expect(
      run("|A|B|C|\n|-|-|-|\n|x^|y|", (doc, at) =>
        transposeTable(doc, at, TIGHT),
      ),
    ).toBe(["| A | x |", "| --- | --- |", "| B | y |", "| C |  |"].join("\n"));
  });

  it("transposes a header-only table", () => {
    expect(
      run("|A|B|C|\n|-|-|-|", (doc, at) => transposeTable(doc, at, PADDED)),
    ).toBe(["| A   |", "| --- |", "| B   |", "| C   |"].join("\n"));
  });

  it("keeps indentation and escaped pipes", () => {
    expect(
      run("- item\n  |A|B|\n  |-|:-:|\n  |x\\|y^|z|", (doc, at) =>
        transposeTable(doc, at, TIGHT),
      ),
    ).toBe(
      ["- item", "  | A | x\\|y |", "  | --- | --- |", "  | B | z |"].join(
        "\n",
      ),
    );
  });

  it("keeps the caret in the corresponding logical cell", () => {
    const { doc, offset } = caret("|A|B|\n|-|-|\n|1^|2|\n|3|4|");
    const plan = transposeTable(doc, offset, PADDED);
    const next = applyChanges(doc, plan.changes);
    expect(
      next.slice(plan.select?.from ?? 0, (plan.select?.from ?? 0) + 1),
    ).toBe("1");
  });

  it("does nothing outside a table or inside a fence", () => {
    const outside = transposeTable("plain^ text", 5, PADDED);
    expect(outside.changes).toHaveLength(0);
    const fenced = ["```", "|A|B|", "|-|-|", "|^1|2|", "```"].join("\n");
    expect(run(fenced, (doc, at) => transposeTable(doc, at, PADDED))).toBe(
      fenced.replace("^", ""),
    );
  });
});

describe("tableFromDelimited", () => {
  it("builds a table from tab-separated values", () => {
    expect(tableFromDelimited("a\tb\nc\td", PADDED)).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"),
    );
  });

  it("keeps comma-containing TSV as tab-separated", () => {
    expect(tableFromDelimited('a\tb\n"c,d"\te', PADDED)).toBe(
      ["| a   | b   |", "| --- | --- |", "| c,d | e   |"].join("\n"),
    );
  });

  it("keeps a comma inside a quoted CSV field in one cell", () => {
    expect(tableFromDelimited('"a,b",c\nd,e', PADDED)).toBe(
      ["| a,b | c   |", "| --- | --- |", "| d   | e   |"].join("\n"),
    );
  });

  it("turns a newline inside a quoted field into a line break", () => {
    expect(tableFromDelimited('"x\ny",b\nc,d', PADDED)).toBe(
      ["| x<br>y | b   |", "| ------ | --- |", "| c      | d   |"].join("\n"),
    );
  });

  it("escapes pipes, which would otherwise split a cell", () => {
    expect(tableFromDelimited("a|b\tc\nd\te", PADDED)).toBe(
      ["| a\\|b | c   |", "| ---- | --- |", "| d    | e   |"].join("\n"),
    );
  });

  it("drops the trailing empty row a spreadsheet always adds", () => {
    expect(tableFromDelimited("a\tb\nc\td\n\t", PADDED)).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"),
    );
  });

  it("builds a one-column table from lines without a separator", () => {
    expect(tableFromDelimited("hello\nworld", PADDED)).toBe(
      ["| hello |", "| ----- |", "| world |"].join("\n"),
    );
  });

  it("keeps a name's comma in one cell instead of splitting it", () => {
    expect(tableFromDelimited("Smith, John\nDoe, Jane", PADDED)).toBe(
      ["| Smith, John |", "| ----------- |", "| Doe, Jane   |"].join("\n"),
    );
  });

  it("still reads an unquoted CSV as comma-separated", () => {
    expect(tableFromDelimited("a,b\nc,d", PADDED)).toBe(
      ["| a   | b   |", "| --- | --- |", "| c   | d   |"].join("\n"),
    );
  });

  it("refuses text that cannot be a table", () => {
    expect(tableFromDelimited("", PADDED)).toBeNull();
    expect(tableFromDelimited("   \n\n", PADDED)).toBeNull();
    expect(tableFromDelimited("a\tb", PADDED)).toBeNull();
  });
});

describe("delimitedFromTable", () => {
  it("writes one comma-separated line per row", () => {
    expect(
      delimitedFromTable(
        [
          ["a", "b"],
          ["c", "d"],
        ],
        ",",
      ),
    ).toBe("a,b\nc,d");
  });

  it("quotes a cell holding a comma", () => {
    expect(delimitedFromTable([["a,b", "c"]], ",")).toBe('"a,b",c');
  });

  it("doubles a quote inside a quoted cell", () => {
    expect(delimitedFromTable([['say "hi"', "c"]], ",")).toBe('"say ""hi""",c');
  });

  it("quotes a cell that starts with a quote", () => {
    expect(delimitedFromTable([['"a"', "b"]], ",")).toBe('"""a""",b');
  });

  it("pads a short row out to the widest one", () => {
    expect(delimitedFromTable([["a", "b", "c"], ["1"]], ",")).toBe(
      "a,b,c\n1,,",
    );
  });

  it("leaves a comma alone when the delimiter is a tab", () => {
    expect(delimitedFromTable([["a,b", "c"]], "\t")).toBe("a,b\tc");
  });

  it("round-trips back through tableFromDelimited", () => {
    const rows = [
      ["a,b", "c"],
      ["d", "e"],
    ];
    expect(tableFromDelimited(delimitedFromTable(rows, ","), PADDED)).toBe(
      renderTable(rows, [], PADDED),
    );
  });
});

describe("jsonFromTable", () => {
  it("turns the header row into keys", () => {
    expect(
      jsonFromTable([
        ["a", "b"],
        ["1", "2"],
      ]),
    ).toBe('[{"a":"1","b":"2"}]');
  });

  it("keeps every value a string", () => {
    expect(jsonFromTable([["n"], ["007"]])).toBe('[{"n":"007"}]');
  });

  it("names a blank header after its column", () => {
    expect(
      jsonFromTable([
        ["a", ""],
        ["1", "2"],
      ]),
    ).toBe('[{"a":"1","column-2":"2"}]');
  });

  it("numbers a repeated header", () => {
    expect(
      jsonFromTable([
        ["a", "a"],
        ["1", "2"],
      ]),
    ).toBe('[{"a":"1","a-2":"2"}]');
  });

  it("pads a short row out", () => {
    expect(jsonFromTable([["a", "b"], ["1"]])).toBe('[{"a":"1","b":""}]');
  });

  it("writes an empty array for a header-only table", () => {
    expect(jsonFromTable([["a"]])).toBe("[]");
  });
});

describe("tableToText", () => {
  it("writes one tab-separated line per row", () => {
    expect(
      run("| a | b |\n| - | - |\n| c^ | d |", (doc, at) =>
        tableToText(doc, at),
      ),
    ).toBe("a\tb\nc\td");
  });

  it("keeps an empty cell as an empty field", () => {
    expect(
      run("| a | b |\n| - | - |\n|^  | d |", (doc, at) => tableToText(doc, at)),
    ).toBe("a\tb\n\td");
  });

  it("unescapes a piped cell back into a pipe", () => {
    expect(
      run("| a\\|b | c |\n| ---- | - |\n| d^ | e |", (doc, at) =>
        tableToText(doc, at),
      ),
    ).toBe("a|b\tc\nd\te");
  });

  it("keeps a header-only table as one line", () => {
    expect(
      run("| a | b |\n| -^ | - |", (doc, at) => tableToText(doc, at)),
    ).toBe("a\tb");
  });

  it("does nothing outside a table", () => {
    const { doc, offset } = caret("plain ^text");
    expect(tableToText(doc, offset).changes.length).toBe(0);
  });

  it("quotes a cell holding a tab, which would otherwise shift a column", () => {
    expect(
      run("| a | b |\n| - | - |\n| c\td^ | e |", (doc, at) =>
        tableToText(doc, at),
      ),
    ).toBe(["a\tb", '"c\td"\te'].join("\n"));
  });

  it("round-trips back through tableFromDelimited", () => {
    const table = tableFromDelimited("a\tb\nc\td", PADDED) ?? "";
    expect(applyChanges(table, tableToText(table, 0).changes)).toBe(
      "a\tb\nc\td",
    );
  });
});

describe("insertCellBreak", () => {
  function breakAt(input: string): string | null {
    const from = input.indexOf("[");
    const to = input.indexOf("]");
    const doc = input.replace("]", "").replace("[", "");
    const plan = insertCellBreak(doc, [{ from, to: to < 0 ? from : to - 1 }]);
    return plan && applyChanges(doc, plan.changes);
  }

  it("inserts a break where the caret is", () => {
    expect(breakAt("|a|b|\n|-|-|\n|one[|d|")).toBe("|a|b|\n|-|-|\n|one<br>|d|");
  });

  it("replaces the selection instead of breaking the row", () => {
    expect(breakAt("|a|b|\n|-|-|\n|o[ne]|d|")).toBe("|a|b|\n|-|-|\n|o<br>|d|");
  });

  it("leaves prose alone so the editor keeps its own Shift+Enter", () => {
    expect(breakAt("plain [prose")).toBeNull();
  });
});

describe("isTableLine", () => {
  it("rejects a line whose only pipe is an embed size", () => {
    expect(isTableLine("![[Pasted image.png|100]]")).toBe(false);
  });

  it("rejects a line whose only pipe is a link alias", () => {
    expect(isTableLine("[[Note|alias]]")).toBe(false);
    expect(isTableLine("![[Note#^abc|alias]]")).toBe(false);
  });

  it("accepts a row whose pipes sit outside the link", () => {
    expect(isTableLine("| a | ![[b.png|100]] |")).toBe(true);
    expect(isTableLine("| a | [[b|alias]] |")).toBe(true);
  });

  it("accepts a plain row", () => {
    expect(isTableLine("| a | b |")).toBe(true);
    expect(isTableLine("a | b")).toBe(true);
    expect(isTableLine("|-|-|")).toBe(true);
  });
});

describe("parseTableSize", () => {
  it("reads columns first, the way Word labels the grid", () => {
    expect(parseTableSize("3x4")).toEqual({ columns: 3, rows: 4 });
    expect(parseTableSize("10x8")).toEqual({ columns: 10, rows: 8 });
  });

  it("rejects a header alone: a Markdown table needs a body row", () => {
    expect(parseTableSize("3x1")).toBeNull();
    expect(parseTableSize("3x0")).toBeNull();
  });

  it("rejects anything that is not two positive numbers", () => {
    expect(parseTableSize("0x4")).toBeNull();
    expect(parseTableSize("3 x 4")).toBeNull();
    expect(parseTableSize("3*4")).toBeNull();
    expect(parseTableSize("3x")).toBeNull();
    expect(parseTableSize("3")).toBeNull();
    expect(parseTableSize("")).toBeNull();
  });
});

describe("emptyTable", () => {
  it("writes a header, a rule, and the body rows the grid asked for", () => {
    expect(emptyTable(3, 4, TIGHT)).toBe(
      [
        "|  |  |  |",
        "| --- | --- | --- |",
        "|  |  |  |",
        "|  |  |  |",
        "|  |  |  |",
      ].join("\n"),
    );
  });

  it("counts the header in `rows`, so 2x2 is the smallest", () => {
    expect(emptyTable(2, 2, TIGHT).split("\n")).toHaveLength(3);
  });

  it("pads cells when the setting asks for it", () => {
    expect(emptyTable(2, 2, PADDED)).toBe(
      ["|     |     |", "| --- | --- |", "|     |     |"].join("\n"),
    );
  });
});

function block(input: string, table: string): { text: string; caret: number } {
  const { doc, offset } = caret(input);
  const plan = insertTableBlock(doc, [{ from: offset, to: offset }], table);
  return {
    caret: plan.select?.from ?? -1,
    text: applyChanges(doc, plan.changes),
  };
}

describe("insertTableBlock", () => {
  const T = "| a | b |\n| --- | --- |\n| a | b |";

  it("adds nothing around a table that opens a file", () => {
    expect(block("^", T).text).toBe(T);
  });

  it("breaks out of a paragraph: a table cannot interrupt one", () => {
    expect(block("hello^", T).text).toBe(`hello\n\n${T}`);
  });

  it("adds one blank line when the caret starts a line", () => {
    expect(block("hello\n^", T).text).toBe(`hello\n\n${T}`);
  });

  it("adds nothing when a blank line is already there", () => {
    expect(block("hello\n\n^", T).text).toBe(`hello\n\n${T}`);
  });

  it("breaks out of the text that follows", () => {
    expect(block("^world", T).text).toBe(`${T}\n\nworld`);
    expect(block("^\nworld", T).text).toBe(`${T}\n\nworld`);
    expect(block("^\n\nworld", T).text).toBe(`${T}\n\nworld`);
  });

  it("leaves the caret in the first cell, the way Word does", () => {
    const { text, caret: at } = block("hello^", T);
    expect(text.slice(at, at + 1)).toBe("a");
  });
});
