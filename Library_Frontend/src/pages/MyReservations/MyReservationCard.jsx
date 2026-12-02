import {
  AccessAlarm,
  Book,
  CalendarToday,
  CheckCircle,
  Close,
  HourglassBottom,
  MenuBook,
  Notifications,
  Replay,
} from "@mui/icons-material";
import { getStatusColor } from "./getStatusColor";
import { Button, Divider } from "@mui/material";
import { useNavigate } from "react-router";
import { formatDate, formatDateTime } from "../../utils/formatDate";

const MyReservationCard = ({
  reservation,
  onCancel,
  cancellingId,
  onReserveAgain,
  reservingId,
}) => {
  const navigate = useNavigate();

  const statusColors = getStatusColor(reservation.status);
  const isFulfilled = reservation.status === "FULFILLED";
  const canReserveAgain = ["CANCELLED", "EXPIRED"].includes(reservation.status);

  const getStatusIcon = (status) => {
    const iconClass = "w-5 h-5";
    const icons = {
      PENDING: <HourglassBottom className={iconClass} />,
      AVAILABLE: <CalendarToday className={iconClass} />,
      FULFILLED: <CheckCircle className={iconClass} />,
      CANCELLED: <Close className={iconClass} />,
      EXPIRED: <AccessAlarm className={iconClass} />,
    };

    return icons[status] || <AccessAlarm className={iconClass} />;
  };

  const isCancelling = cancellingId === reservation.id;
  const isReserving = reservingId === reservation.id;
  return (
    <div
      className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1
                    overflow-hidden border border-gray-200 flex flex-col h-full"
    >
      {/* Status Banner */}
      <div
        className={`bg-gradient-to-br px-4 py-3 flex items-center justify-between ${statusColors.gradient}`}
      >
        <div className="flex items-center gap-2">
          <span className={`${statusColors.text}`}>
            {getStatusIcon(reservation.status)}
          </span>
          <span
            className={`font-bold text-sm uppercase tracking-wider ${statusColors.text}`}
          >
            {reservation.status}
          </span>
        </div>
      </div>
      {/* Book details */}
      <div className="p-4 flex flex-col flex-1">
        {/* book header */}
        <div className="mb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
              <Book className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900 leading-snug line-clamp-2">
                {reservation.bookTitle}
              </h3>
              <p className="text-sm text-gray-600 mt-0.5">
                {reservation.bookAuthor}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                ISBN {reservation.bookIsbn}
              </p>
            </div>
          </div>
        </div>
        <Divider />
        {/* Timeline */}
        <div className="space-y-3 my-3">
          <div className="flex items-start gap-2">
            <AccessAlarm className="w-4 h-4 text-gray-400 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">
                Reserved
              </p>
              <p className="text-sm font-semibold text-gray-700">
                {formatDate(reservation.reservedAt)}
              </p>
            </div>
          </div>
          {reservation.availableAt && (
            <div className="flex items-start gap-2">
              <CalendarToday className="w-4 h-4 text-green-400 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-green-500 uppercase">
                  Available At
                </p>
                <p className="text-sm font-semibold text-green-700">
                  {formatDate(reservation.availableAt)}
                </p>
              </div>
            </div>
          )}
          {reservation.status === "PENDING" && (
            <div className="flex items-start gap-2">
              <HourglassBottom
                sx={{ fontSize: 16 }}
                className="text-amber-500 mt-0.5"
              />
              <div>
                <p className="text-xs font-semibold text-amber-600 uppercase">
                  Queue
                </p>
                <p className="text-sm font-semibold text-gray-700">
                  {reservation.queuePosition === 1
                    ? "You're next"
                    : `#${reservation.queuePosition} in queue`}
                </p>
              </div>
            </div>
          )}

          {reservation.status === "AVAILABLE" && !reservation.isExpired && (
            <div className="flex items-start gap-2">
              <Notifications
                sx={{ fontSize: 16 }}
                className="text-red-500 mt-0.5"
              />
              <div>
                <p className="text-xs font-semibold text-red-600 uppercase">
                  Collect by
                </p>
                <p className="text-sm font-semibold text-red-700">
                  {formatDateTime(reservation.availableUntil)}
                </p>
              </div>
            </div>
          )}
          {reservation.fulfilledAt && (
            <div className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-blue-400 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-blue-500 uppercase">
                  Fulfilled
                </p>
                <p className="text-sm font-semibold text-blue-700">
                  {formatDate(reservation.fulfilledAt)}
                </p>
              </div>
            </div>
          )}
        </div>
        <Divider />
        {/* Action Buttons */}
        <div className="space-y-3 mt-auto">
          {reservation.canBeCancelled && (
            <Button
              variant="outlined"
              fullWidth
              color="error"
              onClick={() => onCancel(reservation.id)}
              disabled={isCancelling}
              startIcon={<Close />}
              sx={{
                height: "50px",
                // borderColor: "#667eea",
                // color: "#667eea",
                textTransform: "none",
                fontWeight: 600,
                // "&:hover": {
                //   borderColor: "#764ba2",
                //   bgcolor: "rgba(102,126,234,0.05)",
                // },
              }}
            >
              {isCancelling ? "Cancelling..." : "Cancel Reservation"}
            </Button>
          )}
          {isFulfilled && (
            <Button
              variant="outlined"
              fullWidth
              startIcon={<MenuBook />}
              onClick={() => navigate("/my-loans")}
              sx={{
                height: "50px",
                borderColor: "#4F46E5",
                color: "#4F46E5",
                textTransform: "none",
                fontWeight: 600,
                "&:hover": {
                  borderColor: "#4338CA",
                  bgcolor: "rgba(102,126,234,0.05)",
                },
              }}
            >
              View Loan
            </Button>
          )}
          {canReserveAgain && (
            <Button
              variant="contained"
              fullWidth
              startIcon={<Replay />}
              onClick={() => onReserveAgain(reservation)}
              disabled={isReserving}
              sx={{
                height: "50px",
                bgcolor: "#4F46E5",
                textTransform: "none",
                fontWeight: 600,
                "&:hover": {
                  bgcolor: "#4338CA",
                  //   bgcolor: "rgba(102,126,234,0.05)",
                },
              }}
            >
              {isReserving ? "Reserving..." : "Reserve again"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyReservationCard;
