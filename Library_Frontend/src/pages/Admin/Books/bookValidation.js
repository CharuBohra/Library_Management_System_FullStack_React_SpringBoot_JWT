// helpers: small, reusable checks
const isBlank = (text) => text.trim() === "";
const isWholeNumber = (text) => Number.isInteger(Number(text));
const hasMaxTwoDecimals = (text) => /^\d+(\.\d{1,2})?$/.test(text.trim());

const textOrNull = (text) => (text.trim() === "" ? null : text.trim());
const numberOrNull = (text) => (isBlank(text) ? null : Number(text));
// takes everything it needs, returns { fieldName: "message" }
// an empty object = the form is valid
export const validateBook = (values, isEdit, copiesOut) => {
  const errors = {};

  // ── Required fields ──
  if (!isEdit) {
    if (isBlank(values.isbn)) errors.isbn = "ISBN is required";
    else if (values.isbn.trim().length > 20)
      errors.isbn = "ISBN can be at most 20 characters";
  }

  if (isBlank(values.title)) errors.title = "Title is required";
  else if (values.title.trim().length > 255)
    errors.title = "Title can be at most 255 characters";

  if (isBlank(values.author)) errors.author = "Author is required";
  else if (values.author.trim().length > 255)
    errors.author = "Author can be at most 255 characters";

  if (values.genreId === "") errors.genreId = "Choose a genre";

  if (isBlank(values.totalCopies)) {
    errors.totalCopies = "Total copies is required";
  } else if (
    !isWholeNumber(values.totalCopies) ||
    Number(values.totalCopies) < 0
  ) {
    errors.totalCopies = "Total copies must be a whole number, 0 or more";
  } else if (isEdit && Number(values.totalCopies) < copiesOut) {
    errors.totalCopies = `${copiesOut} copies are out, so the total can't be below ${copiesOut}`;
  }

  // ── Optional fields: empty is fine, filled must follow the rules ──
  if (values.publisher.trim().length > 100)
    errors.publisher = "Publisher can be at most 100 characters";
  if (values.language.trim().length > 20)
    errors.language = "Language can be at most 20 characters";
  if (values.description.trim().length > 2000)
    errors.description = "Description can be at most 2000 characters";
  if (values.coverImageUrl.trim().length > 500)
    errors.coverImageUrl = "URL can be at most 500 characters";

  if (!isBlank(values.pages)) {
    const n = Number(values.pages);
    if (!isWholeNumber(values.pages) || n < 1 || n > 50000) {
      errors.pages = "Pages must be a whole number from 1 to 50,000";
    }
  }

  if (!isBlank(values.price)) {
    if (!hasMaxTwoDecimals(values.price)) {
      errors.price = "Price must be 0 or more, with at most 2 decimals";
    }
  }

  return errors;
};

export const buildBookPayload = (values, isEdit) => {
  const payload = {
    title: values.title.trim(),
    author: values.author.trim(),
    genreId: Number(values.genreId),
    totalCopies: Number(values.totalCopies),
    publisher: textOrNull(values.publisher),
    language: textOrNull(values.language),
    pages: numberOrNull(values.pages),
    publicationDate: textOrNull(values.publicationDate),
    description: textOrNull(values.description),
    price: numberOrNull(values.price),
    coverImageUrl: textOrNull(values.coverImageUrl),
  };

  // ISBN only when adding (the edit endpoint doesn't accept this)
  if (!isEdit) {
    payload.isbn = values.isbn.trim();
  }

  //finished body
  return payload;
};
