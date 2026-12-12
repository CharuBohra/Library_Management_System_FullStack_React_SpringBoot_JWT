import { Button } from "@mui/material";

const BookRow = ({ book }) => {
  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{book.title}</div>
        <div className="text-sm text-gray-500">{book.isbn}</div>
      </td>
      <td className=" px-4 py-3 text-gray-600">{book.author}</td>
      <td className=" px-4 py-3 text-gray-600">{book.genreName}</td>
      <td className="px-4 py-3 font-semibold text-gray-600">
        {book.availableCopies}/{book.totalCopies}
      </td>
      <td className="text-left px-4 py-3 text-gray-600">
        {book.damagedCopies}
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
          variant="contained"
          fullWidth
          size="small"
          sx={{
            minWidth: 128,
            height: "40px",
            whiteSpace: "nowrap",
            bgcolor: "#4F46E5",
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            "&:hover": {
              bgcolor: "#4338CA",
              //   bgcolor: "rgba(102,126,234,0.05)",
            },
          }}
        >
          Edit
        </Button>
      </td>
    </tr>
  );
};

export default BookRow;
