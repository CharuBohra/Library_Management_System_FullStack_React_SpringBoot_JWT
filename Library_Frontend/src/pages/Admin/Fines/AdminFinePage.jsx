import { useState } from "react";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import { useEffect } from "react";
import { getAllFines, waiveFine } from "../../../api/finesApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TablePagination,
} from "@mui/material";
import { FINE_STATUSES, FINE_TYPES } from "../../MyFines/fineConfig";
import AdminFineRow from "./AdminFineRow";
import WaiveFineDialog from "./WaiveFineDialog";

const COLUMNS = [
  { label: "Member" },
  { label: "Book" },
  { label: "Type" },
  { label: "Amount" },
  { label: "Outstanding" },
  { label: "Status" },
  { label: "Date" },
  { label: "Actions", srOnly: true },
];

const AdminFinePage = () => {
  const [fineStatus, setFineStatus] = useState("");
  const [fineType, setFineType] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    fines: [],
    total: 0,
    error: null,
  });

  const [waivingFine, setWaivingFine] = useState(null);
  const [waiveBusy, setWaiveBusy] = useState(false);
  const [waiveError, setWaiveError] = useState(null);

  const requestKey = `${reloadCount} | ${fineStatus} | ${fineType} | ${page} | ${size}`;

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await getAllFines({
          status: fineStatus || undefined,
          type: fineType || undefined,
          page,
          size,
        });
        if (!ignore) {
          setResult({
            key: requestKey,
            fines: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            fines: [],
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
  }, [requestKey, fineStatus, fineType, page, size]);

  const handlePageChange = (_, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setSize(Number(event.target.value));
    setPage(0);
  };

  const handleFineStatusChange = (status) => {
    setFineStatus(status);
    setPage(0);
  };

  const handleFineTypeChange = (type) => {
    setFineType(type);
    setPage(0);
  };

  const handleWaiveFineOpen = (fine) => {
    setWaivingFine(fine);
    setWaiveError(null);
  };

  const handleWaiveFineClose = () => {
    setWaivingFine(null);
  };

  const handleWaiveFineSave = async (body) => {
    setWaiveBusy(true);
    setWaiveError(null);
    try {
      await waiveFine(body);
      setWaivingFine(null);
      setReloadCount((c) => c + 1);
    } catch (error) {
      setWaiveError(getErrorMessage(error));
    } finally {
      setWaiveBusy(false);
    }
  };

  const loading = result.key !== requestKey;
  const visibleFines = result.fines;

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading fines...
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
    if (visibleFines.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No fines match these filters.
          </td>
        </tr>
      );
    }
    return visibleFines.map((fine) => (
      <AdminFineRow
        key={fine.id}
        fine={fine}
        onWaive={handleWaiveFineOpen}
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
          title="Fines"
          subtitle="Review, filter and waive member fines"
        />
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden">
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4 p-4">
            {/* Status Dropdown */}
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="fineStatus-label">Status</InputLabel>
                <Select
                  labelId="fineStatus-label"
                  id="fineStatus-select"
                  value={fineStatus}
                  label="Status"
                  onChange={(e) => handleFineStatusChange(e.target.value)}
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
                  {Object.entries(FINE_STATUSES).map(([code, info]) => (
                    <MenuItem key={code} value={code}>
                      {info.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="fineType-label">Type</InputLabel>
                <Select
                  labelId="fineType-label"
                  id="fineType-select"
                  value={fineType}
                  label="Type"
                  onChange={(e) => handleFineTypeChange(e.target.value)}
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
                  {Object.entries(FINE_TYPES).map(([code, info]) => (
                    <MenuItem key={code} value={code}>
                      {info.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
          </div>
          {/* {overdueResult && (
            <div
              role="status"
              className="flex items-center justify-between text-sm font-semibold rounded-lg border border-green-700 bg-green-100 px-3.5 py-2.5 mx-4 mb-4 text-green-700"
            >
              {overdueResult}
              <Button size="small" onClick={() => setOverdueResult(null)}>
                Dismiss
              </Button>
            </div>
          )} */}
          <div className="relative overflow-x-auto">
            <table className=" w-full min-w-[960px] text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="uppercase tracking-wide font-semibold text-xs text-left">
                  {COLUMNS.map((col) => {
                    return (
                      <th key={col.label} className="px-4 py-3">
                        {col.srOnly ? (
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
      {waivingFine && (
        <WaiveFineDialog
          open
          fine={waivingFine}
          busy={waiveBusy}
          error={waiveError}
          onClose={handleWaiveFineClose}
          onSubmit={handleWaiveFineSave}
        />
      )}
    </div>
  );
};

export default AdminFinePage;
