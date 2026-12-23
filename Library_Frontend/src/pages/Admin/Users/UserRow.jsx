import { formatDateTime } from "../../../utils/formatDate";
import { USER_ROLE_CONFIG } from "./userConfig";

const UserRow = ({ user }) => {
  const userRoleInfo = USER_ROLE_CONFIG[user.role] ?? {
    label: user.role,
    color: "bg-gray-50 text-gray-700",
  };
  return (
    <tr className="border-b border-gray-200 last:border-0 hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{user.fullName}</div>
      </td>
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{user.email}</div>
      </td>
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{user.phone}</div>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex px-3 py-1 rounded-full text-xs ${userRoleInfo.color}`}
        >
          {userRoleInfo.label}
        </span>
      </td>
      <td className=" px-4 py-3 font-semibold text-gray-600">
        {user.lastLogin ? formatDateTime(user.lastLogin) : "—"}
      </td>
    </tr>
  );
};

export default UserRow;
