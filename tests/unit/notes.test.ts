import { describe, expect, it } from "vitest";
import { parseNewNote, searchTerms, ValidationError } from "@/lib/notes";

describe("parseNewNote", () => {
  it("trims and accepts Vietnamese text", () => {
    expect(parseNewNote({ title: "  Nấu phở bò ", body: " Mua bánh phở " })).toEqual({
      title: "Nấu phở bò",
      body: "Mua bánh phở",
    });
    expect(parseNewNote({ title: "Ghi chú" })).toEqual({ title: "Ghi chú", body: null });
  });

  it("counts characters, not bytes", () => {
    expect(parseNewNote({ title: "ă".repeat(200) }).title).toHaveLength(200);
    expect(() => parseNewNote({ title: "ă".repeat(201) })).toThrow(ValidationError);
  });

  it("rejects bad input", () => {
    for (const input of [null, "x", {}, { title: "" }, { title: 1 }, { title: "a", body: 2 }]) {
      expect(() => parseNewNote(input)).toThrow(ValidationError);
    }
  });
});

describe("searchTerms", () => {
  it("keeps letters with diacritics and digits", () => {
    expect(searchTerms("  Hà   Nội 2026 ")).toBe("Hà Nội 2026");
  });

  it("strips full-text operators and quotes", () => {
    expect(searchTerms('+phở -bò "cà phê"* (x) ~y @3 <z>')).toBe("phở bò cà phê x y 3 z");
    expect(searchTerms("'; DROP TABLE notes; --")).toBe("DROP TABLE notes");
  });
});
