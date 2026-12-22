import { useState } from "react";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import {
  Button,
  MenuItem,
  TablePagination,
  TableSortLabel,
  TextField,
} from "@mui/material";
import { SHOW_OPTIONS } from "./reservationConfig";
import {
  cancelReservation,
  fulfillReservation,
  getAllReservations,
} from "../../../api/reservationApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import ReservationRow, { RESERVATION_ACTIONS } from "./ReservationRow";
import { useEffect } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";

const COLUMNS = [
  { label: "Member", field: null },
  { label: "Book", field: null },
  { label: "Status", field: "status" },
  { label: "Queue", field: "queuePosition" },
  { label: "Reserved", field: "reservedAt" },
  { label: "Actions", field: null, srOnly: true },
];

const AdminReservationPage = () => {
  const [showFilter, setShowFilter] = useState("ACTIVE");
  const [reloadCount, setReloadCount] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [sortBy, setSortBy] = useState("reservedAt");
  const [sortDirection, setSortDirection] = useState("DESC"); // the default view

  const requestKey = `${reloadCount} | ${showFilter} | ${page} | ${size} | ${sortBy}| ${sortDirection}`;

  const [result, setResult] = useState({
    key: null,
    reservations: [],
    total: 0,
    error: null,
  });

  // ── Row actions (fulfil / cancel) ──
  const [pendingAction, setPendingAction] = useState(null); // { action, reservation } waiting for confirmation
  const [actionBusyId, setActionBusyId] = useState(null); // id of the reservation being processed
  const [actionError, setActionError] = useState(null); // server message, shown in the dialog
  const [actionMessage, setActionMessage] = useState(null); // success text, shown above the table

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      let filterParams = {};
      if (showFilter === "ACTIVE") {
        filterParams = { activeOnly: true };
      } else if (showFilter !== "") {
        filterParams = { status: showFilter };
      }

      try {
        const data = await getAllReservations({
          ...filterParams,
          page,
          size,
          sortBy,
          sortDirection,
        });
        if (!ignore) {
          setResult({
            key: requestKey,
            reservations: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            reservations: [],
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

  // The row calls this: both actions need confirmation, so just open the dialog
  const handleReservationAction = (action, reservation) => {
    setActionError(null);
    setActionMessage(null); // clear the old success message
    setPendingAction({ action, reservation });
  };

  // The dialog's confirm button calls this: actually do it
  const runReservationAction = async (action, reservation) => {
    setActionBusyId(reservation.id);
    setActionError(null);
    try {
      switch (action) {
        case RESERVATION_ACTIONS.FULFIL:
          await fulfillReservation(reservation.id);
          setActionMessage(`Book lent to ${reservation.userName}.`);
          break;
        case RESERVATION_ACTIONS.CANCEL:
          await cancelReservation(reservation.id);
          setActionMessage("Reservation cancelled.");
          break;
      }
      setPendingAction(null); // close the dialog
      setReloadCount((c) => c + 1); // the list and queue positions change
    } catch (error) {
      setActionError(getErrorMessage(error)); // the dialog stays open and shows it
    } finally {
      setActionBusyId(null);
    }
  };

  const loading = result.key !== requestKey;
  const visibleReservations = result.reservations;

  const pendingReservation = pendingAction?.reservation;
  const isFulfil = pendingAction?.action === RESERVATION_ACTIONS.FULFIL;
  const isHoldingCopy = pendingReservation?.status === "AVAILABLE";

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading reservations...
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
    if (visibleReservations.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No reservations match these filters.
          </td>
        </tr>
      );
    }
    return visibleReservations.map((reservation) => (
      <ReservationRow
        key={reservation.id}
        reservation={reservation}
        busy={actionBusyId === reservation.id}
        onAction={handleReservationAction}
        // onEdit={handleOpenEdit}
        // onAction={handleBookAction}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50">
      <PageContainer>
        <PageHeader
          title="Reservations"
          subtitle="Manage the waiting list and copies held for members"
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
              {SHOW_OPTIONS.map((option) => (
                <MenuItem key={option.value || "ALL"} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </div>
          {actionMessage && (
            <div
              role="status"
              className="flex items-center justify-between text-sm font-semibold rounded-lg border border-green-700 bg-green-100 px-3.5 py-2.5 mx-4 mb-4 text-green-700"
            >
              {actionMessage}
              <Button size="small" onClick={() => setActionMessage(null)}>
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
      {pendingAction && (
        <ConfirmDialog
          open
          title={isFulfil ? "Lend this book now?" : "Cancel reservation?"}
          message={
            isFulfil
              ? `Check out "${pendingReservation.bookTitle}" to ${pendingReservation.userName} and complete their reservation.`
              : `Remove ${pendingReservation.userName} from the waiting list for "${pendingReservation.bookTitle}".` +
                (isHoldingCopy
                  ? " The copy held for them will go to the next person waiting, or back on the shelf."
                  : "")
          }
          confirmLabel={isFulfil ? "Lend book" : "Cancel reservation"}
          busy={actionBusyId !== null}
          error={actionError}
          onConfirm={() => {
            runReservationAction(
              pendingAction.action,
              pendingAction.reservation,
            );
          }}
          onCancel={() => {
            setPendingAction(null);
            setActionError(null);
          }}
        />
      )}
    </div>
  );
};

export default AdminReservationPage;
