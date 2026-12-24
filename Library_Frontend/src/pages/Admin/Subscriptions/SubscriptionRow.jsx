import { formatDate } from "../../../utils/formatDate";
import { formatMoney } from "../../../utils/formatMoney";
import { SUBSCRIPTION_STATUS_CONFIG } from "./subscriptionConfig";

const SubscriptionRow = ({ subscription }) => {
  let status;
  if (subscription.cancelledAt) {
    status = "CANCELLED";
  } else if (subscription.active && !subscription.isExpired) {
    status = "ACTIVE";
  } else {
    status = "ENDED";
  }

  const statusInfo = SUBSCRIPTION_STATUS_CONFIG[status] ?? {
    label: status,
    color: "bg-gray-50 text-gray-700",
  };

  let statusNote = null;
  let statusNoteColor = "text-gray-500";
  if (status === "ACTIVE") {
    statusNote = `${subscription.daysRemaining} days left`;
    if (subscription.daysRemaining <= 7) statusNoteColor = "text-amber-700"; // the renewal reminder
  } else if (status === "CANCELLED") {
    statusNote = `Cancelled ${formatDate(subscription.cancelledAt)}`;
  }

  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-bold text-gray-900">{subscription.userName}</div>
        <div className="text-xs text-gray-500">{subscription.userEmail}</div>
      </td>
      <td className="px-4 py-3">
        <div className="font-bold text-gray-900">{subscription.planName}</div>
        <div className="text-xs text-gray-500">{subscription.planCode}</div>
      </td>
      <td className="px-4 py-3">
        <div className="font-medium text-gray-900">
          {formatMoney(subscription.price)}
        </div>
      </td>

      <td className=" px-4 py-3 font-medium text-gray-600">
        {formatDate(subscription.startDate)} -{" "}
        {formatDate(subscription.endDate)}
      </td>
      <td className="px-4 py-3">
        <div
          className={`inline-flex px-3 py-1 font-semibold rounded-full text-xs ${statusInfo.color}`}
        >
          {statusInfo.label}
        </div>
        {statusNote && (
          <div className={`text-xs mt-1 ${statusNoteColor}`}>{statusNote}</div>
        )}
      </td>
    </tr>
  );
};

export default SubscriptionRow;
