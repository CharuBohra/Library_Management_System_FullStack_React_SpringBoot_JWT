import { MoreVert } from "@mui/icons-material";
import { Button, IconButton, Menu, MenuItem } from "@mui/material";
import { useState } from "react";
const colorCopies = (availableCopies) => {
  if (availableCopies === 0) {
    return { classes: "text-red-600 text-sm" };
  }
  if (availableCopies === 1) {
    return { classes: "text-amber-600 text-sm" };
  }
  if (availableCopies > 1) {
    return { classes: "text-gray-600 text-sm" };
  }
  return { classes: "text-gray-600" };
};

export const BOOK_ACTIONS = {
  DEACTIVATE: "deactivate",
  RESTORE: "restore",
  REPAIR: "repair",
  WRITE_OFF: "writeOff",
};

const BookRow = ({ book, busy, onEdit, onAction }) => {
  const [menuAnchor, setMenuAnchor] = useState(null);

  const openMenu = (event) => {
    setMenuAnchor(event.currentTarget);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
  };
  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{book.title}</div>
        <div className="text-sm text-gray-500">{book.isbn}</div>
      </td>
      <td className=" px-4 py-3 text-gray-600">{book.author}</td>
      <td className=" px-4 py-3 text-gray-600">{book.genreName}</td>
      <td
        className={`px-4 py-3 font-bold ${colorCopies(book.availableCopies).classes}`}
      >
        {book.availableCopies}/{book.totalCopies}
      </td>
      <td className="text-left px-4 py-3 text-gray-600">
        <span
          className={`inline-flex  gap-1.5 px-3 py-2 ${book.damagedCopies > 0 ? "bg-amber-100 text-amber-600" : "text-gray-700"} rounded-full text-xs `}
        >
          {book.damagedCopies}
        </span>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex  gap-1.5 px-3 py-2 ${book.active ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-700"} rounded-full text-xs `}
        >
          {book.active ? "Active" : "Inactive"}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <Button
          variant="outlined"
          size="small"
          disabled={busy}
          onClick={() => onEdit(book)}
          sx={{
            whiteSpace: "nowrap",
            color: "#4F46E5",
            bgcolor: "white",
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            "&:hover": {
              bgcolor: "whitesmoke",
            },
            "&.Mui-disabled": {
              bgcolor: "#C7D2FE", // light indigo
              color: "white",
            },
          }}
        >
          Edit
        </Button>
        <IconButton
          size="small"
          aria-label={`More actions for ${book.title}`}
          onClick={openMenu}
          disabled={busy}
        >
          <MoreVert />
        </IconButton>

        <Menu
          anchorEl={menuAnchor}
          open={menuAnchor !== null}
          onClose={closeMenu}
        >
          {/* menu list  */}
          <MenuItem
            onClick={() => {
              closeMenu();
              onAction(
                book.active ? BOOK_ACTIONS.DEACTIVATE : BOOK_ACTIONS.RESTORE,
                book,
              );
            }}
          >
            {book.active ? "Deactivate" : "Restore"}
          </MenuItem>
          <MenuItem
            onClick={() => {
              closeMenu();
              onAction(BOOK_ACTIONS.REPAIR, book);
            }}
            disabled={book.damagedCopies === 0}
          >
            Repair one copy
          </MenuItem>
          <MenuItem
            onClick={() => {
              closeMenu();
              onAction(BOOK_ACTIONS.WRITE_OFF, book);
            }}
            disabled={book.damagedCopies === 0}
          >
            Write off one copy
          </MenuItem>
        </Menu>
      </td>
    </tr>
  );
};

export default BookRow;
