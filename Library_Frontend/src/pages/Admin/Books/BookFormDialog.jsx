import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from "@mui/material";
import { useState } from "react";
import { validateBook } from "./bookValidation";

const toText = (value) => (value == null ? "" : String(value));
const BookFormDialog = ({
  initialBook,
  genres,
  onClose,
  onSubmit,
  open,
  busy,
  error,
}) => {
  const [isbn, setIsbn] = useState(initialBook?.isbn ?? "");
  const [title, setTitle] = useState(initialBook?.title ?? "");
  const [author, setAuthor] = useState(initialBook?.author ?? "");
  const [genreId, setGenreId] = useState(initialBook?.genreId ?? "");
  const [totalCopies, setTotalCopies] = useState(
    toText(initialBook?.totalCopies),
  );
  const [publisher, setPublisher] = useState(initialBook?.publisher ?? "");
  const [publicationDate, setPublicationDate] = useState(
    initialBook?.publicationDate ?? "",
  );
  const [language, setLanguage] = useState(initialBook?.language ?? "");
  const [pages, setPages] = useState(toText(initialBook?.pages));
  const [description, setDescription] = useState(
    initialBook?.description ?? "",
  );
  const [price, setPrice] = useState(toText(initialBook?.price));
  const [coverImageUrl, setCoverImageUrl] = useState(
    initialBook?.coverImageUrl ?? "",
  );
  const [submitted, setSubmitted] = useState(false);

  const isEdit = initialBook != null;

  // copies that are out = total − available (only meaningful in edit mode)
  const copiesOut = isEdit
    ? initialBook.totalCopies - initialBook.availableCopies
    : 0;

  const errors = validateBook(
    {
      isbn,
      title,
      author,
      genreId,
      totalCopies,
      publisher,
      publicationDate,
      language,
      pages,
      description,
      price,
      coverImageUrl,
    },
    isEdit,
    copiesOut,
  );

  const isValid = Object.keys(errors).length === 0;

  const handleClose = () => {
    if (!busy) onClose();
  };
  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>{isEdit ? "Edit Book" : "Add Book"}</DialogTitle>
      <DialogContent>
        {error && (
          <div
            role="alert"
            className={
              "text-sm p-3 rounded-lg border text-red-700 border-red-700 bg-red-50 mt-3"
            }
          >
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <TextField
            label="ISBN"
            required
            disabled={isEdit}
            helperText={
              isEdit ? "ISBN can't be changed" : submitted ? errors.isbn : ""
            }
            error={submitted && !!errors.isbn}
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
            fullWidth
          />
          <TextField
            label="Title"
            value={title}
            error={submitted && !!errors.title}
            helperText={submitted ? errors.title : ""}
            required
            onChange={(e) => setTitle(e.target.value)}
            fullWidth
          />
          <TextField
            label="Author"
            required
            value={author}
            error={submitted && !!errors.author}
            helperText={submitted ? errors.author : ""}
            onChange={(e) => setAuthor(e.target.value)}
            fullWidth
          />
          <TextField
            select
            label="Genre"
            required
            value={genreId}
            error={submitted && !!errors.genreId}
            helperText={submitted ? errors.genreId : ""}
            onChange={(e) => setGenreId(e.target.value)}
            fullWidth
          >
            {genres.map((genre) => (
              <MenuItem key={genre.id} value={genre.id}>
                {genre.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Total Copies"
            type="number"
            required
            value={totalCopies}
            error={submitted && !!errors.totalCopies}
            helperText={
              submitted
                ? errors.totalCopies
                : isEdit
                  ? `${copiesOut} copies are out`
                  : ""
            }
            onChange={(e) => setTotalCopies(e.target.value)}
            fullWidth
          />
          <TextField
            label="Price"
            type="number"
            value={price}
            error={submitted && !!errors.price}
            helperText={submitted ? errors.price : ""}
            onChange={(e) => setPrice(e.target.value)}
            fullWidth
          />
          <TextField
            label="Publisher"
            value={publisher}
            error={submitted && !!errors.publisher}
            helperText={submitted ? errors.publisher : ""}
            onChange={(e) => setPublisher(e.target.value)}
            fullWidth
          />
          <TextField
            label="Language"
            value={language}
            error={submitted && !!errors.language}
            helperText={submitted ? errors.language : ""}
            onChange={(e) => setLanguage(e.target.value)}
            fullWidth
          />
          <TextField
            type="number"
            label="Pages"
            value={pages}
            error={submitted && !!errors.pages}
            helperText={submitted ? errors.pages : ""}
            onChange={(e) => setPages(e.target.value)}
            fullWidth
          />
          <TextField
            type="date"
            label="Publication Date"
            value={publicationDate}
            error={submitted && !!errors.publicationDate}
            helperText={submitted ? errors.publicationDate : ""}
            onChange={(e) => setPublicationDate(e.target.value)}
            fullWidth
            slotProps={{
              inputLabel: {
                shrink: true,
              },
            }}
          />
          <TextField
            label="Cover Image"
            value={coverImageUrl}
            error={submitted && !!errors.coverImageUrl}
            helperText={submitted ? errors.coverImageUrl : ""}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            className="md:col-span-2"
            fullWidth
          />
          <TextField
            label="Description"
            value={description}
            multiline
            minRows={4}
            className="md:col-span-2"
            error={submitted && !!errors.description}
            helperText={submitted ? errors.description : ""}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
          />
        </div>
      </DialogContent>
      <DialogActions></DialogActions>
    </Dialog>
  );
};

export default BookFormDialog;
