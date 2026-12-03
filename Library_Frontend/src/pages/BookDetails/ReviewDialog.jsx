import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Rating,
  TextField,
} from "@mui/material";
import { useState } from "react";

const ReviewDialog = ({
  open,
  initialReview,
  busy,
  error,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState(initialReview?.title ?? "");
  const [rating, setRating] = useState(initialReview?.rating ?? null);
  const [reviewText, setReviewText] = useState(initialReview?.reviewText ?? "");

  const textLength = reviewText.trim().length;
  const isValid =
    rating !== null &&
    textLength >= 10 &&
    textLength <= 2000 &&
    title.length <= 200;
  const isEdit = initialReview !== null && initialReview !== undefined;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isEdit ? "Edit your review" : "Write a review"}
      </DialogTitle>

      <DialogContent>
        <Rating value={rating} onChange={(e, v) => setRating(v)} />
        <TextField
          label="Title (Optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          fullWidth
          margin="normal"
        />
        <TextField
          label="Your review"
          value={reviewText}
          multiline
          minRows={4}
          onChange={(e) => setReviewText(e.target.value)}
          helperText={`${textLength} characters (min 10)`}
          fullWidth
          margin="normal"
        />
        {error && <p className="text-red-700 text-sm mt-2">{error}</p>}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          disabled={!isValid || busy}
          variant="contained"
          onClick={() =>
            onSubmit({
              rating,
              title: title.trim(),
              reviewText: reviewText.trim(),
            })
          }
        >
          {busy ? "Saving..." : isEdit ? "Save changes" : "Submit"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ReviewDialog;
