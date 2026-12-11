import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";

describe("parseCsv", () => {
  it("keeps quoted commas, escaped quotes, multiline fields, and an optional BOM", () => {
    const text = `\uFEFF"ID","Description"\r\n"1","He said ""hello""\r\nand left, really"\r\n`;
    expect(parseCsv(text)).toEqual([
      ["ID", "Description"],
      ["1", 'He said "hello"\r\nand left, really'],
    ]);
  });

  it("does not split a row on a newline that sits inside quotes", () => {
    const rows = parseCsv('"a","line1\nline2","b"\n"c","d","e"\n');
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual(["c", "d", "e"]);
  });
});
