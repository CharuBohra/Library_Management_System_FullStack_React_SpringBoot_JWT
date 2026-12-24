import api from "./client";

export const getMyPayment = async (paymentId) => {
  const response = await api.get(`/api/payments/my/${paymentId}`);
  return response.data;
};

export const getAllPayments = async (params) => {
  const response = await api.get("/api/payments", { params });
  return response.data;
};
