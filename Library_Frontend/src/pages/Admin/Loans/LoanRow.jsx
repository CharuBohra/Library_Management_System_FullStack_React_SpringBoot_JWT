import { Button } from "@mui/material";
import { formatDate } from "../../../utils/formatDate";
import { formatMoney } from "../../../utils/formatMoney";
import { LOAN_STATUS_CONFIG } from "./loanConfig";

const LoanRow = ({ loan }) => {
  let dueNote = null;
  if (loan.isOverdue) dueNote = `${loan.overdueDays} days late`;
  else if (!loan.returnDate && loan.status === "CHECKED_OUT")
    dueNote = `${loan.remainingDays} days left`;

  const statusInfo = LOAN_STATUS_CONFIG[loan.status] ?? {
    label: loan.status,
    color: "bg-gray-50 text-gray-700",
  };

  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{loan.bookTitle}</div>
        <div className="text-xs font-semibold text-gray-500">
          {loan.bookIsbn}
        </div>
      </td>
      <td className=" px-4 py-3 text-gray-600">
        <div className="font-semibold text-gray-900">{loan.userName}</div>
        <div className="text-xs font-semibold text-gray-500">
          {loan.userEmail}
        </div>
      </td>
      <td className=" px-4 py-3 text-gray-600">
        {formatDate(loan.checkoutDate)}
      </td>
      <td className={`px-4 py-3 font-semibold text-gray-600`}>
        <span>{formatDate(loan.dueDate)}</span>
        {dueNote && (
          <div
            className={`text-xs ${loan.isOverdue ? "text-red-500" : "text-gray-500"}`}
          >
            {dueNote}
          </div>
        )}
      </td>
      <td className=" px-4 py-3 font-semibold text-gray-600">
        {formatDate(loan.returnDate)}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex gap-1.5 px-3 py-2 ${statusInfo.color} rounded-full text-xs `}
        >
          {statusInfo.label}
        </span>
      </td>
      <td className=" px-4 py-3 font-semibold text-gray-600">
        {Number(loan.fineAmount) > 0 ? formatMoney(loan.fineAmount) : "—"}
      </td>
      <td className="px-4 py-3 text-right">
        <Button
          variant="outlined"
          size="small"
          disabled
          //   disabled={busy}
          //   onClick={() => onEdit(book)}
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
          Check In
        </Button>
      </td>
    </tr>
  );
};

export default LoanRow;
