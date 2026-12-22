import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import { useState } from "react";
import { FINE_TYPES } from "../../MyFines/fineConfig";
import { formatMoney } from "../../../utils/formatMoney";

const WaiveFineDialog = ({ open, fine, busy, error, onClose, onSubmit }) => {
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleClose = () => {
    if (!busy) onClose();
  };

  const reasonTooShort = reason.trim().length < 5;

  const typeInfo = FINE_TYPES[fine.type] ?? { label: fine.type };

  const handleSubmit = (e) => {
    e.preventDefault();

    setSubmitted(true);

    if (reasonTooShort) return;

    onSubmit({ fineId: fine.id, reason: reason.trim() });
  };
  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Waive Fine</DialogTitle>
      <form noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <div className="rounded-lg bg-gray-50 border border-gray-100 mb-4 p-4">
            <div className="font-semibold text-gray-700">{fine.userName}</div>
            <div className="font-medium text-gray-500">{fine.userEmail}</div>

            {/* What for */}
            <div className="mt-2 text-sm text-gray-700">
              {typeInfo.label} fine for{" "}
              <span className="font-semibold">{fine.bookTitle}</span>
            </div>
            {fine.reason && (
              <div className="font-semibold text-gray-500">{fine.reason}</div>
            )}

            <div className="mt-3 flex items-baseline justify-between border-t border-gray-200 pt-3">
              <span className="text-sm text-gray-700">Amount to waive</span>
              <span className="text-lg font-bold text-red-700">
                {formatMoney(fine.amountOutstanding)}
              </span>
            </div>
          </div>
          <TextField
            label="Reason"
            value={reason}
            required
            multiline
            minRows={4}
            slotProps={{
              htmlInput: {
                maxLength: 500,
              },
            }}
            error={submitted && reasonTooShort} // red outline only after a Waive attempt
            helperText={
              submitted && reasonTooShort
                ? "Please give a reason (at least 5 characters)" // the error message
                : `${reason.length} / 500` // otherwise, the counter
            }
            onChange={(e) => setReason(e.target.value)}
            fullWidth
          />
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
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} variant="outlined" onClick={handleClose}>
            Cancel
          </Button>
          <Button disabled={busy} variant="contained" type="submit">
            {busy ? "Waiving fine..." : "Waive"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default WaiveFineDialog;
