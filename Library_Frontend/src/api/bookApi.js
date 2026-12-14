import api from "./client";

export const getBooks = async (params) => {
  const response = await api.get("/api/books", {
    params,
  });
  return response.data;
};

export const getBookById = async (id) => {
  const response = await api.get(`/api/books/${id}`);
  return response.data;
};

export const getBookStats = async () => {
  const response = await api.get("/api/books/stats");
  return response.data;
};

export const addBook = async (bookData) => {
  const response = await api.post("/api/books", bookData);
  return response.data;
};

export const updateBook = async (id, bookData) => {
  const response = await api.put(`/api/books/${id}`, bookData);
  return response.data;
};

export const deactivateBook = async (id) => {
  const response = await api.delete(`/api/books/${id}/soft-delete`);
  return response.data;
};

export const restoreBook = async (id) => {
  const response = await api.post(`/api/books/${id}/restore`);
  return response.data;
};

export const repairDamagedCopy = async (id) => {
  const response = await api.post(`/api/books/${id}/damaged-copies/repair`);
  return response.data;
};

export const writeOffDamagedCopy = async (id) => {
  const response = await api.post(`/api/books/${id}/damaged-copies/write-off`);
  return response.data;
};
