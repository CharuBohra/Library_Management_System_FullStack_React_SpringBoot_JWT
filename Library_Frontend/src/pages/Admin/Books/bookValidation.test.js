import { describe, it, expect } from "vitest";
import { validateBook, buildBookPayload } from "./bookValidation";

// A complete, VALID form (strings, like the real inputs).
// Each test copies it and changes ONE field.
const validValues = () => ({
  isbn: "978-0261102217",
  title: "The Hobbit",
  author: "J.R.R. Tolkien",
  genreId: 3,
  totalCopies: "5",
  publisher: "",
  publicationDate: "",
  language: "",
  pages: "",
  description: "",
  price: "",
  coverImageUrl: "",
});

describe("validateBook: happy path", () => {
  it("returns no errors for a valid form", () => {
    const errors = validateBook(validValues(), false, 0);

    expect(errors).toEqual({});
  });
});

describe("validateBook: required fields", () => {
  it("requires a title", () => {
    const values = { ...validValues(), title: "" };

    const errors = validateBook(values, false, 0);

    expect(errors.title).toBe("Title is required");
  });

  it("treats a title of only spaces as empty", () => {
    const values = { ...validValues(), title: "   " };

    expect(validateBook(values, false, 0).title).toBe("Title is required");
  });

  it("requires an author", () => {
    const values = { ...validValues(), author: "" };

    expect(validateBook(values, false, 0).author).toBe("Author is required");
  });

  it("requires a genre", () => {
    const values = { ...validValues(), genreId: "" };

    expect(validateBook(values, false, 0).genreId).toBe("Choose a genre");
  });

  it("requires total copies", () => {
    const values = { ...validValues(), totalCopies: "" };

    expect(validateBook(values, false, 0).totalCopies).toBe(
      "Total copies is required",
    );
  });
});

describe("validateBook: ISBN", () => {
  it("requires an ISBN when adding", () => {
    const values = { ...validValues(), isbn: "" };

    expect(validateBook(values, false, 0).isbn).toBe("ISBN is required");
  });

  it("does not check the ISBN when editing", () => {
    const values = { ...validValues(), isbn: "" };

    expect(validateBook(values, true, 0).isbn).toBeUndefined();
  });
});

describe("validateBook: title length (boundaries)", () => {
  it("accepts a title of exactly 255 characters", () => {
    const values = { ...validValues(), title: "a".repeat(255) };

    expect(validateBook(values, false, 0).title).toBeUndefined();
  });

  it("rejects a title of 256 characters", () => {
    const values = { ...validValues(), title: "a".repeat(256) };

    expect(validateBook(values, false, 0).title).toBeDefined();
  });
});

describe("validateBook: pages (optional, 1 to 50,000)", () => {
  // it.each runs the same test once per row: [input, should it have an error?]
  it.each([
    ["", false], // empty is fine (optional)
    ["0", true], // one below the minimum
    ["1", false], // the minimum
    ["50000", false], // the maximum
    ["50001", true], // one above the maximum
    ["12.5", true], // not a whole number
    ["abc", true], // not a number
  ])("pages %s → error: %s", (pages, hasError) => {
    const values = { ...validValues(), pages };

    const errors = validateBook(values, false, 0);

    expect(errors.pages !== undefined).toBe(hasError);
  });
});

describe("validateBook: price (optional, 2 decimals max)", () => {
  it.each([
    ["", false],
    ["10", false],
    ["9.99", false],
    ["9.999", true],
    ["-1", true],
  ])("price %s → error: %s", (price, hasError) => {
    const values = { ...validValues(), price };

    expect(validateBook(values, false, 0).price !== undefined).toBe(hasError);
  });
});

describe("validateBook: total copies when editing", () => {
  it("accepts a total equal to the copies that are out", () => {
    const values = { ...validValues(), totalCopies: "2" };

    expect(validateBook(values, true, 2).totalCopies).toBeUndefined();
  });

  it("rejects a total below the copies that are out", () => {
    const values = { ...validValues(), totalCopies: "1" };

    expect(validateBook(values, true, 2).totalCopies).toBeDefined();
  });
});

describe("buildBookPayload", () => {
  it("trims the required text fields", () => {
    const values = {
      ...validValues(),
      title: "  The Hobbit  ",
      author: " J.R.R. Tolkien ",
    };

    const body = buildBookPayload(values, false);

    expect(body.title).toBe("The Hobbit");
    expect(body.author).toBe("J.R.R. Tolkien");
  });

  it("turns empty optional text fields into null", () => {
    const body = buildBookPayload(validValues(), false);

    expect(body.publisher).toBeNull();
    expect(body.language).toBeNull();
    expect(body.description).toBeNull();
    expect(body.coverImageUrl).toBeNull();
    expect(body.publicationDate).toBeNull();
  });

  it("keeps filled optional text, trimmed", () => {
    const values = { ...validValues(), publisher: "  HarperCollins " };

    expect(buildBookPayload(values, false).publisher).toBe("HarperCollins");
  });

  it("converts number fields from text to real numbers", () => {
    const values = {
      ...validValues(),
      totalCopies: "5",
      pages: "310",
      price: "12.50",
    };

    const body = buildBookPayload(values, false);

    expect(body.totalCopies).toBe(5); // 5, not "5"
    expect(body.pages).toBe(310);
    expect(body.price).toBe(12.5);
  });

  it("turns empty pages and price into null", () => {
    const body = buildBookPayload(validValues(), false);

    expect(body.pages).toBeNull();
    expect(body.price).toBeNull();
  });

  it("includes the trimmed ISBN when adding", () => {
    const values = { ...validValues(), isbn: " 978-0261102217 " };

    const body = buildBookPayload(values, false);

    expect(body.isbn).toBe("978-0261102217");
  });

  it("leaves out the ISBN completely when editing", () => {
    const body = buildBookPayload(validValues(), true);

    expect(body).not.toHaveProperty("isbn");
  });
});
