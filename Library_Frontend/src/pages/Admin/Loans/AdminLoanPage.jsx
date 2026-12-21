import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TablePagination,
  TableSortLabel,
} from "@mui/material";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import { Add, Schedule } from "@mui/icons-material";
import { useState } from "react";
import { useEffect } from "react";
import {
  checkInLoan,
  checkoutForMember,
  searchLoans,
  updateOverdueLoans,
} from "../../../api/loanApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import LoanRow from "./LoanRow";
import { LOAN_STATUS_CONFIG } from "./loanConfig";
import CheckInDialog from "./CheckInDialog";
import CheckoutDialog from "./CheckoutDialog";
import ConfirmDialog from "../../components/ConfirmDialog";

const COLUMNS = [
  { label: "Book", field: null },
  { label: "Member", field: null },
  { label: "Checked out", field: "checkoutDate" },
  { label: "Due", field: "dueDate" },
  { label: "Returned", field: "returnDate" },
  { label: "Status", field: "status" },
  { label: "Fine", field: null },
  { label: "Actions", field: null, srOnly: true },
];

const AdminLoanPage = () => {
  const [reloadCount, setReloadCount] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState("DESC");
  const [statusFilter, setStatusFilter] = useState("");

  const [checkingInLoan, setCheckingInLoan] = useState(null);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [checkInError, setCheckInError] = useState(null);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [overdueBusy, setOverdueBusy] = useState(false);
  const [overdueError, setOverdueError] = useState(null);
  const [overdueResult, setOverdueResult] = useState(null);

  const requestKey = `${reloadCount} | ${statusFilter} | ${page} | ${size} | ${sortBy}| ${sortDir}`;

  const [result, setResult] = useState({
    key: null,
    loans: [],
    total: 0,
    error: null,
  });

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await searchLoans({
          status: statusFilter || undefined,
          page,
          size,
          sortBy,
          sortDir,
        });
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: [],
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
  }, [requestKey, statusFilter, page, size, sortBy, sortDir]);

  const handleStatusChange = (status) => {
    setStatusFilter(status);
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
      setSortDir((prev) => (prev === "ASC" ? "DESC" : "ASC"));
    } else {
      // Rule 2: new column → switch to it, start A→Z
      setSortBy(field);
      setSortDir("ASC");
    }
    setPage(0); //return to page 0 , for any change in order
  };

  const handleCheckInOpen = (loan) => {
    setCheckingInLoan(loan);
    setCheckInError(null);
  };

  const handleCheckInClose = () => {
    setCheckingInLoan(null);
  };

  const handleCheckInSave = async (body) => {
    setCheckInBusy(true);
    setCheckInError(null);
    try {
      await checkInLoan(body);
      setCheckingInLoan(null);
      setReloadCount((c) => c + 1);
    } catch (error) {
      setCheckInError(getErrorMessage(error));
    } finally {
      setCheckInBusy(false);
    }
  };

  const handleCheckoutOpen = () => {
    setCheckoutOpen(true);
    setCheckoutError(null);
  };

  const handleCheckoutClose = () => {
    setCheckoutOpen(false);
  };

  const handleCheckoutSave = async (userId, body) => {
    setCheckoutBusy(true);
    setCheckoutError(null);
    try {
      await checkoutForMember(userId, body);
      setCheckoutOpen(false);
      setReloadCount((c) => c + 1);
    } catch (error) {
      setCheckoutError(getErrorMessage(error));
    } finally {
      setCheckoutBusy(false);
    }
  };

  const handleRunOverdue = async () => {
    setOverdueBusy(true);
    setOverdueError(null);
    try {
      const data = await updateOverdueLoans();
      setConfirmOpen(false);
      if (data === 0) {
        setOverdueResult("No loans were newly overdue.");
      } else if (data === 1) {
        setOverdueResult("1 loan marked as overdue.");
      } else {
        setOverdueResult(`${data} loans marked as overdue.`);
      }
      setReloadCount((c) => c + 1);
    } catch (error) {
      setOverdueError(getErrorMessage(error));
    } finally {
      setOverdueBusy(false);
    }
  };

  const loading = result.key !== requestKey;
  const visibleLoans = result.loans;

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading Loans...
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
    if (visibleLoans.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No loans match these filters.
          </td>
        </tr>
      );
    }
    return visibleLoans.map((loan) => (
      <LoanRow
        key={loan.id}
        loan={loan}
        onCheckIn={handleCheckInOpen}
        // busy={actionBusyId === book.id}
        // onEdit={handleOpenEdit}
        // onAction={handleBookAction}
      />
    ));
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50">
      <PageContainer>
        <PageHeader
          title="Loans"
          subtitle="Track every loan, due date and return"
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="contained"
                onClick={handleCheckoutOpen}
                disabled={overdueBusy}
                startIcon={<Add sx={{ fontSize: 18 }} />}
                sx={{
                  bgcolor: "#4F46E5",
                  textTransform: "none",
                  fontWeight: 600,
                  "&:hover": {
                    bgcolor: "#4338CA",
                  },
                  "&.Mui-disabled": {
                    bgcolor: "#C7D2FE", // light indigo
                    color: "white",
                  },
                }}
              >
                Checkout Book
              </Button>
              <Button
                variant="outlined"
                disabled={overdueBusy}
                onClick={() => {
                  setConfirmOpen(true);
                  setOverdueResult(null);
                }}
                startIcon={<Schedule sx={{ fontSize: 18 }} />}
                sx={{
                  bgcolor: "white",
                  color: "#4F46E5",
                  borderColor: "#4F46E5",
                  textTransform: "none",
                  fontWeight: 600,
                  "&:hover": {
                    bgcolor: "#EEF2FF",
                  },
                  "&.Mui-disabled": {
                    bgcolor: "#C7D2FE", // light indigo
                    color: "white",
                  },
                }}
              >
                Update Overdue
              </Button>
            </div>
          }
        />
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden">
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4 p-4">
            {/* Status Dropdown */}
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="status-label">Status</InputLabel>
                <Select
                  labelId="status-label"
                  id="status-select"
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
                  {Object.entries(LOAN_STATUS_CONFIG).map(([code, info]) => (
                    <MenuItem key={code} value={code}>
                      {info.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
          </div>
          {overdueResult && (
            <div
              role="status"
              className="flex items-center justify-between text-sm font-semibold rounded-lg border border-green-700 bg-green-100 px-3.5 py-2.5 mx-4 mb-4 text-green-700"
            >
              {overdueResult}
              <Button size="small" onClick={() => setOverdueResult(null)}>
                Dismiss
              </Button>
            </div>
          )}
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
                            ? sortDir === "ASC"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        {col.field ? (
                          <TableSortLabel
                            active={isActive}
                            direction={isActive ? sortDir.toLowerCase() : "asc"}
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
      {checkingInLoan && (
        <CheckInDialog
          open
          loan={checkingInLoan}
          busy={checkInBusy}
          error={checkInError}
          onClose={handleCheckInClose}
          onSubmit={handleCheckInSave}
        />
      )}
      {checkoutOpen && (
        <CheckoutDialog
          open
          busy={checkoutBusy}
          error={checkoutError}
          onClose={handleCheckoutClose}
          onSubmit={handleCheckoutSave}
        />
      )}
      {confirmOpen && (
        <ConfirmDialog
          open={confirmOpen}
          title="Update overdue loans?"
          message="Mark every checked-out loan that's past its due date as overdue. This normally runs automatically every night."
          confirmLabel="Update overdue"
          busy={overdueBusy}
          error={overdueError}
          onConfirm={handleRunOverdue}
          onCancel={() => {
            setOverdueError(null);
            setConfirmOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default AdminLoanPage;
