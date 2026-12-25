import { Add, MenuBook, Search } from "@mui/icons-material";
import PageContainer from "../../components/PageContainer";
import PageHeader from "../../components/PageHeader";
import {
  Button,
  FormControl,
  FormControlLabel,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TablePagination,
  TableSortLabel,
  TextField,
} from "@mui/material";
import { useState } from "react";
import { useEffect } from "react";
import {
  addBook,
  deactivateBook,
  getBooks,
  repairDamagedCopy,
  restoreBook,
  updateBook,
  writeOffDamagedCopy,
} from "../../../api/bookApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import { getGenres } from "../../../api/genreApi";
import BookRow from "./BookRow";
import BookFormDialog from "./BookFormDialog";
import ConfirmDialog from "../../components/ConfirmDialog";
import { BOOK_ACTIONS } from "./bookConfig";

const COLUMNS = [
  { label: "Title", field: "title" },
  { label: "Author", field: "author" },
  { label: "Genre", field: null },
  { label: "Copies", field: "availableCopies" },
  { label: "Damaged", field: null },
  { label: "Status", field: null },
  { label: "Action", field: null, srOnly: true },
];

const AdminBookPage = () => {
  const [selectedGenreId, setSelectedGenreId] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(15);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("DESC");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [genres, setGenres] = useState([]);

  const [bookBusy, setBookBusy] = useState(false);
  const [bookError, setBookError] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [result, setResult] = useState({
    key: null,
    books: [],
    total: 0,
    error: null,
  });
  const requestKey = `${reloadCount} | ${selectedGenreId}|${page}|${pageSize}|${sortBy}|${sortDirection}| ${debouncedSearch} | ${includeInactive}`;

  const replaceBookInList = (updatedBook) => {
    setResult((prev) => ({
      ...prev,
      books: prev.books.map((book) =>
        book.id === updatedBook.id ? updatedBook : book,
      ),
    }));
  };
  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await getGenres();
        if (!ignore) setGenres(data);
      } catch {
        if (!ignore) setGenres([]);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await getBooks({
          genreId: selectedGenreId || undefined,
          includeInactive,
          searchTerm: debouncedSearch || undefined,
          page,
          pageSize,
          sortBy,
          sortDirection,
        });
        if (!ignore) {
          setResult({
            key: requestKey,
            books: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            books: [],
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
    selectedGenreId,
    page,
    pageSize,
    sortBy,
    sortDirection,
    includeInactive,
    debouncedSearch,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setPage(0);
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const isDeactivate = pendingAction?.action === BOOK_ACTIONS.DEACTIVATE;
  const pendingBook = pendingAction?.book;

  const handleGenreChange = (genreId) => {
    setSelectedGenreId(genreId);
    setPage(0);
  };

  const handlePageChange = (_, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setPageSize(Number(event.target.value));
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

  const handleSaveBook = async (body) => {
    setBookBusy(true);
    setBookError(null);
    try {
      if (editingBook) {
        const updatedBook = await updateBook(editingBook.id, body);
        replaceBookInList(updatedBook);
      } else {
        await addBook(body);
        setReloadCount((c) => c + 1);
      }
      setDialogOpen(false);
    } catch (error) {
      setBookError(getErrorMessage(error));
    } finally {
      setBookBusy(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingBook(null);
    setBookError(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (book) => {
    setEditingBook(book);
    setBookError(null);
    setDialogOpen(true);
  };

  const runBookAction = async (action, book) => {
    setActionBusyId(book.id);
    setActionError(null);
    try {
      switch (action) {
        case BOOK_ACTIONS.DEACTIVATE: {
          await deactivateBook(book.id);
          setReloadCount((c) => c + 1);
          break;
        }
        case BOOK_ACTIONS.RESTORE: {
          const restoredBook = await restoreBook(book.id);
          replaceBookInList(restoredBook);
          break;
        }
        case BOOK_ACTIONS.REPAIR: {
          const repairedBook = await repairDamagedCopy(book.id);
          replaceBookInList(repairedBook);
          break;
        }
        case BOOK_ACTIONS.WRITE_OFF: {
          const writeOffBook = await writeOffDamagedCopy(book.id);
          replaceBookInList(writeOffBook);
          break;
        }
      }
      setPendingAction(null);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleBookAction = (action, book) => {
    if (
      action === BOOK_ACTIONS.DEACTIVATE ||
      action === BOOK_ACTIONS.WRITE_OFF
    ) {
      setActionError(null);
      setPendingAction({ action: action, book: book });
    } else if (
      action === BOOK_ACTIONS.REPAIR ||
      action === BOOK_ACTIONS.RESTORE
    ) {
      runBookAction(action, book);
    }
  };

  const loading = result.key !== requestKey;
  const visibleBooks = result.books;

  const renderBody = () => {
    // 1. Loading
    if (loading) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            Loading Books...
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
    if (visibleBooks.length === 0) {
      return (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="p-8 text-gray-600 text-center"
          >
            No books match these filters.
          </td>
        </tr>
      );
    }
    return visibleBooks.map((book) => (
      <BookRow
        key={book.id}
        book={book}
        busy={actionBusyId === book.id}
        onEdit={handleOpenEdit}
        onAction={handleBookAction}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 ">
      <PageContainer>
        <PageHeader
          icon={<MenuBook sx={{ fontSize: 56, color: "#A5B4FC" }} />}
          title="Books"
          subtitle="Manage the catalogue, stock and inventory"
          action={
            <Button
              variant="contained"
              onClick={handleOpenAdd}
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
              Add Book
            </Button>
          }
        />
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden">
          {/* Search and Genre Filter  */}
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4 p-4">
            {/* Search Bar */}
            <div className="flex-1">
              <TextField
                fullWidth
                placeholder="Search by Title , Author or ISBN"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
            {/* Genre Dropdown */}
            <div className="md:w-64">
              <FormControl fullWidth>
                <InputLabel id="genre-label">Genre</InputLabel>
                <Select
                  labelId="genre-label"
                  id="genre-select"
                  value={selectedGenreId}
                  label="Genre"
                  onChange={(e) => handleGenreChange(e.target.value)}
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
                  <MenuItem value="">All genres</MenuItem>
                  {genres?.map((genre) => (
                    <MenuItem key={genre.id} value={genre.id}>
                      {genre.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
            {/* Toggle inactive */}
            <FormControlLabel
              control={
                <Switch
                  checked={includeInactive}
                  onChange={(e) => {
                    setIncludeInactive(e.target.checked);
                    setPage(0);
                  }}
                />
              }
              label="Include Inactive"
            />
          </div>
          {actionError && pendingAction === null && (
            <div
              role="alert"
              className={
                "text-sm p-3 rounded-lg border text-red-700 border-red-700 bg-red-50 my-3 mx-4 flex flex-wrap justify-between"
              }
            >
              {actionError}
              <Button size="small" onClick={() => setActionError(null)}>
                Dismiss
              </Button>
            </div>
          )}
          <div className="relative overflow-x-auto">
            <table className=" w-full min-w-[860px] text-sm">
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
              rowsPerPage={pageSize}
              rowsPerPageOptions={[10, 15, 20, 50]}
              onPageChange={handlePageChange}
              onRowsPerPageChange={handleRowsPerPageChange}
            />
          )}
        </div>
      </PageContainer>
      {dialogOpen && (
        <BookFormDialog
          open
          initialBook={editingBook}
          busy={bookBusy}
          error={bookError}
          genres={genres}
          onSubmit={handleSaveBook}
          onClose={() => setDialogOpen(false)}
        />
      )}
      {pendingAction && (
        <ConfirmDialog
          open
          title={isDeactivate ? "Deactivate book" : "Write off book"}
          message={
            isDeactivate
              ? `Deactivate "${pendingBook.title}"? Members won't be able to find or borrow it.`
              : `Write off one damaged copy of "${pendingBook.title}"? Total copies will go from ${pendingBook.totalCopies} to ${pendingBook.totalCopies - 1}. This can't be undone.`
          }
          confirmLabel={isDeactivate ? "Deactivate" : "Write off"}
          busy={actionBusyId !== null}
          error={actionError}
          onConfirm={() =>
            runBookAction(pendingAction.action, pendingAction.book)
          }
          onCancel={() => {
            setPendingAction(null);
            setActionError(null);
          }}
        />
      )}
    </div>
  );
};

export default AdminBookPage;
