import { Button } from "@mui/material";
import { formatDate } from "../../../utils/formatDate";
import { formatMoney } from "../../../utils/formatMoney";
import { FINE_STATUSES, FINE_TYPES } from "../../MyFines/fineConfig";

const AdminFineRow = ({ fine, onWaive }) => {
  const canBeWaived =
    fine.status === "PENDING" || fine.status === "PARTIALLY_PAID";

  const fineType = FINE_TYPES[fine.type];
  const fineStatus = FINE_STATUSES[fine.status];

  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className=" px-4 py-3 text-gray-600">
        <div className="font-semibold text-gray-900">{fine.userName}</div>
        <div className="text-xs font-semibold text-gray-500">
          {fine.userEmail}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{fine.bookTitle}</div>
        <div className="text-xs font-semibold text-gray-500">
          {fine.bookIsbn}
        </div>
      </td>
      <td className=" px-4 py-3 text-gray-600">
        <span
          className={`inline-flex gap-1.5 px-3 py-2 ${fineType.classes} rounded-full text-xs `}
        >
          {fineType.label}
        </span>
      </td>
      <td className={`px-4 py-3 font-semibold text-gray-600`}>
        {formatMoney(fine.amount)}
      </td>
      <td className=" px-4 py-3 font-semibold text-gray-600">
        {formatMoney(fine.amountOutstanding)}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex gap-1.5 px-3 py-2 ${fineStatus.classes} rounded-full text-xs `}
        >
          {fineStatus.label}
        </span>
      </td>
      <td className=" px-4 py-3 font-semibold text-gray-600">
        {formatDate(fine.createdAt)}
      </td>
      <td className="px-4 py-3 text-right">
        {canBeWaived && (
          <Button
            variant="outlined"
            size="small"
            onClick={() => onWaive(fine)}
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
            }}
          >
            Waive Fine
          </Button>
        )}
      </td>
    </tr>
  );
};

export default AdminFineRow;
