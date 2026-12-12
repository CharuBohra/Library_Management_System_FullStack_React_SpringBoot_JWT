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

  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 py-8">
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
                  //   bgcolor: "rgba(102,126,234,0.05)",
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
        <div className="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden p-4">
          {/* Search and sort  */}
          <div className="flex flex-col md:flex-row gap-4">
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
                <InputLabel id="genre-label">Genres</InputLabel>
                <Select
                  labelId="genre-label"
                  id="genre-select"
                  value={selectedGenreId}
                  label="Genres"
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
        </div>
      </PageContainer>
    </div>
  );
};

export default AdminBookPage;
