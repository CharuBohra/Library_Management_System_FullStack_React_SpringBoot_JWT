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

export const returnBook = async (bookLoanId) => {
  const response = await api.post("/api/book-loans/checkin", { bookLoanId });
  return response.data;
};

export const renewLoan = async (bookLoanId, extensionDays) => {
  const response = await api.post("/api/book-loans/renew", {
    bookLoanId,
    extensionDays,
  });
  return response.data;
};

export const searchLoans = async (searchChoice) => {
  const response = await api.post("/api/book-loans/search", searchChoice);
  return response.data;
};

export const checkInLoan = async (checkInBody) => {
  const response = await api.post("/api/book-loans/checkin", checkInBody);
  return response.data;
};

export const checkoutForMember = async (userId, body) => {
  const response = await api.post(
    `/api/book-loans/checkout/user/${userId}`,
    body,
  );
  return response.data;
};

export const updateOverdueLoans = async () => {
  const response = await api.post("/api/book-loans/update-overdue");
  return response.data;
};
