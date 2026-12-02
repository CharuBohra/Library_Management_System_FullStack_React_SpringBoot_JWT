import api from "./client";

export const getMyLoans = async (params) => {
  const response = await api.get("/api/book-loans/my", { params });
  return response.data;
};

export const checkoutBook = async (bookId, checkoutDays) => {
  const response = await api.post("/api/book-loans/checkout", {
    bookId,
    checkoutDays,
  });
  return response.data;
};
