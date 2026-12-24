import { useEffect } from "react";
import { useState } from "react";
import { getAllPayments } from "../../../api/paymentApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TablePagination,
  TableSortLabel,
} from "@mui/material";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import { PAYMENT_STATUS_CONFIG, PAYMENT_TYPE_CONFIG } from "./paymentConfig";
import PaymentRow from "./PaymentRow";

const COLUMNS = [
  { label: "Member", field: null },
  { label: "For", field: null },
  { label: "Amount", field: "amount" },
  { label: "Status", field: null },
  { label: "Date", field: "createdAt" },
  { label: "Reference", field: null },
];

const AdminPaymentPage = () => {
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("ASC");
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    payments: [],
    total: 0,
    error: null,
    loadedAt: null,
  });

  const requestKey = `${reloadCount} | ${statusFilter} | ${typeFilter} | ${page} | ${size} | ${sortBy} | ${sortDirection}`;

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await getAllPayments({
          status: statusFilter || undefined,
          type: typeFilter || undefined,
          page,
          size,
          sortBy,
          sortDirection,
        });

        if (!ignore) {
          setResult({
            key: requestKey,
            payments: data.content,
            total: data.totalElements,
            error: null,
            loadedAt: Date.now(),
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            payments: [],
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
  }, [requestKey, statusFilter, typeFilter, page, size, sortBy, sortDirection]);

  const handleStatusChange = (status) => {
    setStatusFilter(status);
    setPage(0); // a new filter starts on the first page
  };

  const handleTypeChange = (type) => {
    setTypeFilter(type);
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
  const visiblePayments = result.payments;

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading payments...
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
    if (visiblePayments.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No payments match these filters.
          </td>
        </tr>
      );
    }
    return visiblePayments.map((payment) => (
      <PaymentRow key={payment.id} payment={payment} now={result.loadedAt} />
    ));
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50">
      <PageContainer>
        <PageHeader
          title="Payments"
          subtitle="Track memberships and fine payments"
        />
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden">
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4 p-4">
            {/* Status Dropdown */}
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="paymentStatus-label">Status</InputLabel>
                <Select
                  labelId="paymentStatus-label"
                  id="paymentStatus-select"
                  value={statusFilter}
                  label="Status"
                  onChange={(e) => handleStatusChange(e.target.value)}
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
                  <MenuItem value="">All Statuses</MenuItem>
                  {Object.entries(PAYMENT_STATUS_CONFIG).map(([code, info]) => (
                    <MenuItem key={code} value={code}>
                      {info.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="paymentType-label">Type</InputLabel>
                <Select
                  labelId="paymentType-label"
                  id="paymentType-select"
                  value={typeFilter}
                  label="Type"
                  onChange={(e) => handleTypeChange(e.target.value)}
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
                  <MenuItem value="">All Types</MenuItem>
                  {Object.entries(PAYMENT_TYPE_CONFIG).map(([code, info]) => (
                    <MenuItem key={code} value={code}>
                      {info.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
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

export default AdminPaymentPage;
