import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from "@mui/material";
import { useEffect } from "react";
import { useState } from "react";
import { getBooks } from "../../../api/bookApi";
import { getAllUsers } from "../../../api/userApi";
import { LOAN_LENGTHS } from "./loanConfig";

const CheckoutDialog = ({ open, busy, error, onClose, onSubmit }) => {
  const [member, setMember] = useState(null);
  const [members, setMembers] = useState([]);

  const [book, setBook] = useState(null);
  const [bookSearch, setBookSearch] = useState("");
  const [bookOptions, setBookOptions] = useState([]);

  const [days, setDays] = useState("");
  const [notes, setNotes] = useState("");

  const [submitted, setSubmitted] = useState(false);

  // Load the members once when the dialog opens
  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const users = await getAllUsers();
        if (!ignore) setMembers(users.filter((u) => u.role !== "ADMIN")); // members only
      } catch {
        if (!ignore) setMembers([]); // fail quietly: the list is just empty
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, []);

  // Search the server 400 ms after typing stops
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const data = await getBooks({
          searchTerm: bookSearch || undefined,
          pageSize: 10,
        });
        if (!ignore) setBookOptions(data.content);
      } catch {
        if (!ignore) setBookOptions([]);
      }
    }, 400);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [bookSearch]);

  const handleClose = () => {
    if (!busy) onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);

    if (!member || !book) return;

    const body = {
      bookId: book.id,
      checkoutDays: days === "" ? undefined : Number(days),
      notes: notes.trim() || undefined,
    };

    onSubmit(member.id, body);
  };
  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Check out a Book</DialogTitle>
      <form noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <div className="flex flex-col gap-4 pt-2">
            <Autocomplete
              options={members}
              getOptionLabel={(u) => `${u.fullName} (${u.email})`}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              value={member}
              onChange={(_, newValue) => setMember(newValue)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  required
                  label="Member"
                  error={submitted && !member}
                  helperText={submitted && !member ? "Choose member" : " "}
                />
              )}
            />

            <Autocomplete
              options={bookOptions}
              getOptionLabel={(b) => b.title}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              filterOptions={(x) => x}
              value={book}
              onChange={(_, newValue) => setBook(newValue)}
              onInputChange={(_, text) => setBookSearch(text)}
              renderOption={(props, b) => (
                <li {...props} key={b.id}>
                  <div>
                    <div className="font-medium">{b.title}</div>
                    <div
                      className={`text-xs ${b.availableCopies === 0 ? "text-amber-500" : "text-gray-500"}`}
                    >
                      {b.author} - {b.availableCopies} available
                    </div>
                  </div>
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  required
                  label="Book"
                  error={submitted && !book}
                  helperText={
                    submitted && !book
                      ? "Choose a book"
                      : "Type to search by title , author or ISBN"
                  }
                />
              )}
            />

            <TextField
              select
              label="Loan Length"
              value={days}
              helperText="Plan default uses the member's maximum"
              onChange={(e) => setDays(e.target.value)}
              fullWidth
            >
              {LOAN_LENGTHS.map((loanLength) => (
                <MenuItem key={loanLength.value} value={loanLength.value}>
                  {loanLength.label}
                </MenuItem>
              ))}
            </TextField>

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
          </div>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} variant="outlined" onClick={handleClose}>
            Cancel
          </Button>
          <Button disabled={busy} variant="contained" type="submit">
            {busy ? "Checking out..." : "Check out"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default CheckoutDialog;
