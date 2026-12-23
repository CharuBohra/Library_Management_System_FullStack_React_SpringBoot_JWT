import { useState } from "react";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import { useEffect } from "react";
import { searchUsers } from "../../../api/userApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import {
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TablePagination,
  TableSortLabel,
  TextField,
} from "@mui/material";
import { Search } from "@mui/icons-material";
import { USER_ROLE_CONFIG } from "./userConfig";
import UserRow from "./UserRow";

const COLUMNS = [
  { label: "Name", field: "fullName" },
  { label: "Email", field: "email" },
  { label: "Phone", field: null },
  { label: "Role", field: null },
  { label: "Last Login", field: "lastLogin" },
];

const AdminUserPage = () => {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("DESC");
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    users: [],
    total: 0,
    error: null,
  });

  const requestKey = `${reloadCount} |  ${debouncedSearch} | ${roleFilter}| ${page} | ${size} | ${sortBy} | ${sortDirection}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [searchInput]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await searchUsers({
          searchTerm: debouncedSearch || undefined,
          role: roleFilter || undefined,
          page,
          size,
          sortBy,
          sortDirection,
        });
        if (!ignore) {
          setResult({
            key: requestKey,
            users: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            users: [],
            total: 0,
            error: getErrorMessage(error),
          });
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [
    requestKey,
    debouncedSearch,
    page,
    size,
    sortBy,
    sortDirection,
    roleFilter,
  ]);

  const handleRoleChange = (role) => {
    setRoleFilter(role);
    setPage(0);
  };

  const handlePageChange = (_, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setSize(Number(event.target.value));
    setPage(0);
  };

  const handleSort = (field) => {
    if (field === sortBy) {
      // Rule 1: same column → flip the direction
      setSortDirection((prev) => (prev === "ASC" ? "DESC" : "ASC"));
    } else {
      // Rule 2: new column → switch to it, start A→Z
      setSortBy(field);
      setSortDirection("ASC");
    }
    setPage(0); //return to page 0 , for any change in order
  };

  const loading = result.key !== requestKey;
  const visibleUsers = result.users;

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading Users...
          </td>
        </tr>
      );
    }
    // 2. Error
    if (result.error) {
      return (
        <tr>
          <td colSpan={COLUMNS.length} className="p-6">
            <div
              role="alert"
              className="rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3"
            >
              <p className="text-red-700 font-semibold">{result.error}</p>
              <button
                type="button"
                onClick={() => setReloadCount((prev) => prev + 1)}
                className="px-4 py-2 text-white rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-700 "
              >
                Try again
              </button>
            </div>
          </td>
        </tr>
      );
    }

    // 3.no data
    if (visibleUsers.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No users match your search.
          </td>
        </tr>
      );
    }
    return visibleUsers.map((user) => <UserRow key={user.id} user={user} />);
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50">
      <PageContainer>
        <PageHeader title="Users" subtitle="Find members and administrator" />
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden">
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4 p-4">
            {/* Search Bar */}
            <div className="flex-1">
              <TextField
                fullWidth
                placeholder="Search by name or email"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search className="text-gray-400" />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    "&:hover fieldset": {
                      borderColor: "#4F46E5",
                    },
                  },
                  "& .Mui-focused fieldset": {
                    borderColor: "#4F46E5",
                  },
                }}
              />
            </div>
            {/* Role Dropdown */}
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="role-label">Role</InputLabel>
                <Select
                  labelId="role-label"
                  id="role-select"
                  value={roleFilter}
                  label="Role"
                  onChange={(e) => handleRoleChange(e.target.value)}
                  sx={{
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#E5E7EB",
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#4F46E5",
                    },
                    "& .Mui-focused .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#4F46E5",
                    },
                  }}
                >
                  <MenuItem value="">All roles</MenuItem>
                  {Object.entries(USER_ROLE_CONFIG).map(([code, info]) => (
                    <MenuItem key={code} value={code}>
                      {info.pluralLabel}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
            {/* Total User Count */}
            <div className="text-right text-shadow-gray-900 font-bold">
              {result.total} users.
            </div>
          </div>
          <div className="relative overflow-x-auto">
            <table className=" w-full min-w-[960px] text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="uppercase tracking-wide font-semibold text-xs text-left">
                  {COLUMNS.map((col) => {
                    const isActive = col.field === sortBy;

                    return (
                      <th
                        key={col.label}
                        className="px-4 py-3"
                        aria-sort={
                          isActive
                            ? sortDirection === "ASC"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        {col.field ? (
                          <TableSortLabel
                            active={isActive}
                            direction={
                              isActive ? sortDirection.toLowerCase() : "asc"
                            }
                            onClick={() => handleSort(col.field)}
                            sx={{
                              "& .MuiTableSortLabel-icon": { opacity: 0.3 }, // faint on inactive columns
                              "&.Mui-active .MuiTableSortLabel-icon": {
                                opacity: 1,
                              }, // full on the active one
                            }}
                          >
                            {col.label}
                          </TableSortLabel>
                        ) : col.srOnly ? (
                          <span className="sr-only">{col.label}</span>
                        ) : (
                          col.label
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>{renderBody()}</tbody>
            </table>
          </div>
          {!result.error && result.total > 0 && (
            <TablePagination
              component="div"
              count={result.total}
              page={page}
              rowsPerPage={size}
              rowsPerPageOptions={[10, 15, 20, 50]}
              onPageChange={handlePageChange}
              onRowsPerPageChange={handleRowsPerPageChange}
            />
          )}
        </div>
      </PageContainer>
    </div>
  );
};

export default AdminUserPage;
