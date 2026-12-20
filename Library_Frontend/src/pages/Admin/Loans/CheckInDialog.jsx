import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
} from "@mui/material";
import { useState } from "react";
import { formatDate } from "../../../utils/formatDate";
import { BOOK_LOAN_CONDITION } from "./loanConfig";
import { WarningAmber } from "@mui/icons-material";

const CheckInDialog = ({ open, loan, busy, error, onClose, onSubmit }) => {
  const [condition, setCondition] = useState("GOOD");
  const [notes, setNotes] = useState("");

  const handleClose = () => {
    if (!busy) onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmedNotes = notes.trim();
    onSubmit({
      bookLoanId: loan.id,
      condition,
      notes: trimmedNotes || undefined,
    });
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Check in Book</DialogTitle>
      <form noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <div className="rounded-lg bg-gray-50 border border-gray-200 mb-4 p-4">
            <div className="text-gray-900 font-semibold">{loan.bookTitle}</div>
            <div className="text-sm text-gray-500">{loan.bookIsbn}</div>

            <div className="text-sm text-gray-700 mt-2">
              Book borrowed by{" "}
              <span className="font-medium">{loan.userName}</span>{" "}
              <span className="text-gray-500">({loan.userEmail})</span>
            </div>
            <div className="text-sm text-gray-700">
              Due {formatDate(loan.dueDate)}
            </div>
          </div>

          {loan.isOverdue && (
            <div
              role="alert"
              className={
                "text-sm p-3 rounded-lg border text-amber-700 border-amber-700 bg-amber-50 mt-3"
              }
            >
              Returned <span className="font-medium">{loan.overdueDays}</span>{" "}
              days late. An overdue fine will be added.
            </div>
          )}

          <div>
            <FormControl component="fieldset">
              <FormLabel component="legend" id={"condition-label"}>
                Condition
              </FormLabel>
              <RadioGroup
                aria-labelledby={"condition-label"}
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                {Object.entries(BOOK_LOAN_CONDITION).map(([code, info]) => {
                  const isLost = code === "LOST";
                  return (
                    <FormControlLabel
                      key={code}
                      value={code}
                      control={<Radio />}
                      sx={{ alignItems: "flex-start", mb: 1 }}
                      label={
                        <div className="pt-2">
                          <div className="font-medium text-gray-900">
                            {info.label}
                          </div>
                          <div
                            className={`text-xs flex items-center gap-1 ${
                              isLost ? "text-red-700" : "text-gray-500"
                            }`}
                          >
                            {isLost && <WarningAmber sx={{ fontSize: 16 }} />}
                            {info.help}
                          </div>
                        </div>
                      }
                    />
                  );
                })}
              </RadioGroup>
            </FormControl>
          </div>

          <TextField
            label="Notes"
            value={notes}
            multiline
            minRows={4}
            slotProps={{
              htmlInput: {
                maxLength: 500,
              },
            }}
            helperText={`${notes.length}/500 characters`}
            onChange={(e) => setNotes(e.target.value)}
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
            {busy ? "Checking in..." : "Check in"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default CheckInDialog;
