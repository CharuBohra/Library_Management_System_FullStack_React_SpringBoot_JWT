import { PAYMENT_STATUS_CONFIG, PAYMENT_TYPE_CONFIG } from "./paymentConfig";
import { formatMoney } from "../../../utils/formatMoney";
import { formatDateTime } from "../../../utils/formatDate";

const PaymentRow = ({ payment, now }) => {
  const statusInfo = PAYMENT_STATUS_CONFIG[payment.paymentStatus] ?? {
    label: payment.paymentStatus,
    color: "bg-gray-50 text-gray-700",
  };
  const typeInfo = PAYMENT_TYPE_CONFIG[payment.paymentType] ?? {
    label: payment.paymentType,
    color: "bg-gray-50 text-gray-700",
  };

  let forText = null;
  if (payment.planName) {
    forText = payment.planName; // membership → "Gold Plan"
  } else if (payment.fineId) {
    forText = `Fine #${payment.fineId}`; // fine → "Fine #12"
  } else if (payment.description) {
    forText = payment.description; // anything else → whatever the system recorded
  }

  // Only failed payments show a reason (compare the CODE, not the label)
  const failureNote =
    payment.paymentStatus === "FAILURE" && payment.failureReason
      ? payment.failureReason
      : null;

  // Not completed for 24 h+, but the hourly job hasn't expired it yet
  const isStale =
    (payment.paymentStatus === "PENDING" ||
      payment.paymentStatus === "PROCESSING") &&
    now - new Date(payment.createdAt).getTime() > 24 * 60 * 60 * 1000;
  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-bold text-gray-900">{payment.userName}</div>
        <div className="text-xs text-gray-500">{payment.userEmail}</div>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${typeInfo.color}`}
        >
          {typeInfo.label}
        </span>
        {forText && <div className="text-xs text-gray-500 mt-1">{forText}</div>}
      </td>
      <td className="px-4 py-3">
        <div className="font-medium text-gray-900">
          {formatMoney(payment.amount)}
        </div>
      </td>
      <td className="px-4 py-3">
        <div
          className={`inline-flex px-3 py-1 font-semibold text-gray-700 rounded-full text-xs ${statusInfo.color}`}
        >
          {statusInfo.label}
        </div>
        {failureNote && (
          <div className="text-xs text-red-700 mt-1">{failureNote}</div>
        )}
        {isStale && (
          <div className="text-xs text-amber-700 mt-1">
            Not completed in 24 h: will expire
          </div>
        )}
      </td>
      <td className=" px-4 py-3 font-medium text-gray-600">
        <div className="font-semibold text-gray-900">
          {formatDateTime(payment.createdAt)}
        </div>
        {payment.completedAt && (
          <div className="text-xs text-gray-500">
            Completed {formatDateTime(payment.completedAt)}
          </div>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="font-mono text-xs text-gray-900">
          {payment.gatewayPaymentId ?? "—"}
        </div>
      </td>
    </tr>
  );
};

export default PaymentRow;
