import { useEffect } from "react";
import { useState } from "react";
import { getAllSubscriptions } from "../../../api/subscriptionApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import {
  MenuItem,
  TablePagination,
  TableSortLabel,
  TextField,
} from "@mui/material";
import { SHOW_SUBSCRIPTION_OPTIONS } from "./subscriptionConfig";
import SubscriptionRow from "./SubscriptionRow";

const COLUMNS = [
  { label: "Member", field: null },
  { label: "Plan", field: "planName" },
  { label: "Price", field: "price" },
  { label: "Period", field: "endDate" },
  { label: "Status", field: null },
];

const AdminSubscriptionPage = () => {
  const [showFilter, setShowFilter] = useState("ACTIVE");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [sortBy, setSortBy] = useState("endDate");
  const [sortDirection, setSortDirection] = useState("ASC");
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    subscriptions: [],
    total: 0,
    error: null,
  });

  const requestKey = `${reloadCount} | ${showFilter} | ${page} | ${size} | ${sortBy} | ${sortDirection}`;

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      let filterParams = {};
      if (showFilter === "ACTIVE") {
        filterParams = { activeOnly: true };
      }

      try {
        const data = await getAllSubscriptions({
          ...filterParams,
          page,
          size,
          sortBy,
          sortDirection,
        });

        if (!ignore) {
          setResult({
            key: requestKey,
            subscriptions: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            subscriptions: [],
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
  }, [requestKey, showFilter, page, size, sortBy, sortDirection]);

  const handleShowChange = (value) => {
    setShowFilter(value);
    setPage(0); // a new filter starts on the first page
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
  const visibleSubscriptions = result.subscriptions;

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading subscriptions...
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
    if (visibleSubscriptions.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No subscriptions match these filters.
          </td>
        </tr>
      );
    }
    return visibleSubscriptions.map((subscription) => (
      <SubscriptionRow key={subscription.id} subscription={subscription} />
    ));
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50">
      <PageContainer>
        <PageHeader
          title="Subscriptions"
          subtitle="See who's subscribed, to which plan, and until when"
        />
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden">
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4 p-4">
            {/* Status Dropdown */}
            <TextField
              select
              label="Show"
              value={showFilter}
              onChange={(e) => handleShowChange(e.target.value)}
              sx={{ minWidth: 240 }}
            >
              {SHOW_SUBSCRIPTION_OPTIONS.map((option) => (
                <MenuItem key={option.value || "ALL"} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            {/* Total User Count */}
            <div className="text-right text-shadow-gray-900 font-bold">
              {result.total} subscriptions.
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

export default AdminSubscriptionPage;
