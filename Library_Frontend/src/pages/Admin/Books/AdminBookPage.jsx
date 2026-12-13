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
  TextField,
} from "@mui/material";
import { useState } from "react";
import { useEffect } from "react";
import { getBooks } from "../../../api/bookApi";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import { getGenres } from "../../../api/genreApi";
import BookRow from "./BookRow";

const AdminBookPage = () => {
  const [selectedGenreId, setSelectedGenreId] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [genres, setGenres] = useState([]);
  const [result, setResult] = useState({
    key: null,
    books: [],
    total: null,
    error: null,
  });
  const requestKey = `${reloadCount} | ${selectedGenreId}| ${debouncedSearch} | ${includeInactive}`;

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
          page: 0,
          pageSize: 20,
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
  }, [requestKey, selectedGenreId, includeInactive, debouncedSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const handleGenreChange = (genreId) => {
    setSelectedGenreId(genreId);
  };

  const loading = result.key !== requestKey;
  const visibleBooks = result.books;

  const renderBooks = () => {
    // 1. Loading
    if (loading) {
      return (
        <div className="p-8 text-gray-600 text-center">Loading your fines…</div>
      );
    }
    // 2. Error
    if (result.error) {
      return (
        <div
          role="alert"
          className="p-6 rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3"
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
      );
    }

    // 3.no data
    if (visibleBooks.length === 0) {
      return (
        <p className="p-8 text-center text-gray-500">
          No fines match these filters.
        </p>
      );
    }

    return (
      <table className=" w-full min-w-[860px] text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr className="uppercase tracking-wide font-semibold text-xs text-left">
            <th className="px-4 py-3">Title</th>
            <th className="px-4 py-3">Author</th>
            <th className="px-4 py-3">Genre</th>
            <th className="px-4 py-3">Copies</th>
            <th className="px-4 py-3">Damaged</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 w-40">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {visibleBooks.map((book) => (
            <BookRow key={book.id} book={book} />
          ))}
        </tbody>
      </table>
    );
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
              disabled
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
                  onChange={(e) => setIncludeInactive(e.target.checked)}
                />
              }
              label="Include Inactive"
            />
          </div>
          <div className="relative overflow-x-auto">{renderBooks()}</div>
        </div>
      </PageContainer>
    </div>
  );
};

export default AdminBookPage;
