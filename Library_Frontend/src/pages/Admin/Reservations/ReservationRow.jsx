import { Button } from "@mui/material";
import { formatDate, formatDateTime } from "../../../utils/formatDate";
import { RESERVATION_STATUS_CONFIG } from "./reservationConfig";

// The codes the row sends up to the page (the page imports these too)
export const RESERVATION_ACTIONS = {
  FULFIL: "fulfil",
  CANCEL: "cancel",
};

const ReservationRow = ({ reservation, busy, onAction }) => {
  // Chip label + colour, with a safe fallback for anything unknown
  const statusInfo = RESERVATION_STATUS_CONFIG[reservation.status] ?? {
    label: reservation.status,
    color: "bg-gray-50 text-gray-700",
  };

  // Is a copy being held for this member right now?
  const isHeld = reservation.status === "AVAILABLE" && !reservation.isExpired;

  // The small line under the chip: how urgent is it?
  let holdNote = null;
  let holdNoteColour = "";
  if (isHeld) {
    const hoursLeft = reservation.hoursUntilExpiry;
    holdNote = `Held until ${formatDateTime(reservation.availableUntil)} · ${hoursLeft}h left`;
    holdNoteColour = hoursLeft <= 6 ? "text-amber-700" : "text-green-700";
  } else if (reservation.status === "AVAILABLE" && reservation.isExpired) {
    holdNote = "Hold has expired";
    holdNoteColour = "text-red-700";
  }

  // Which buttons to show
  const canFulfil = isHeld;
  const canCancel = reservation.canBeCancelled;

  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      {/* Member */}
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">
          {reservation.userName}
        </div>
        <div className="text-xs text-gray-500">{reservation.userEmail}</div>
      </td>

      {/* Book */}
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">
          {reservation.bookTitle}
        </div>
        <div className="text-xs text-gray-500">{reservation.bookIsbn}</div>
      </td>

      {/* Status (+ hold note) */}
      <td className="px-4 py-3">
        <span
          className={`inline-flex px-3 py-1 rounded-full text-xs ${statusInfo.color}`}
        >
          {statusInfo.label}
        </span>
        {holdNote && (
          <div className={`text-xs mt-1 ${holdNoteColour}`}>{holdNote}</div>
        )}
      </td>

      {/* Queue */}
      <td className="px-4 py-3 text-gray-700">
        {reservation.status === "PENDING" && reservation.queuePosition
          ? `#${reservation.queuePosition}`
          : "—"}
      </td>

      {/* Reserved */}
      <td className="px-4 py-3 text-gray-600">
        {formatDate(reservation.reservedAt)}
      </td>

      {/* Actions */}
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <div className="inline-flex gap-2">
          {canFulfil && (
            <Button
              variant="contained"
              size="small"
              disabled={busy}
              onClick={() => onAction(RESERVATION_ACTIONS.FULFIL, reservation)}
              sx={{
                bgcolor: "#4F46E5",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                "&:hover": { bgcolor: "#4338CA" },
              }}
            >
              Fulfil
            </Button>
          )}
          {canCancel && (
            <Button
              variant="outlined"
              size="small"
              disabled={busy}
              onClick={() => onAction(RESERVATION_ACTIONS.CANCEL, reservation)}
              sx={{
                color: "#4F46E5",
                borderColor: "#4F46E5",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
};

export default ReservationRow;
