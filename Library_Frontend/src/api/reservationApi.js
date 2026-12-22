import api from "./client";

export const getMyReservations = async (params) => {
  const response = await api.get("/api/reservations/my", { params });
  return response.data;
};

export const cancelReservation = async (id) => {
  const response = await api.put(`/api/reservations/${id}/cancel`);
  return response.data;
};

export const createReservation = async (bookId) => {
  const response = await api.post("/api/reservations", { bookId: bookId });
  return response.data;
};

export const getAllReservations = async (params) => {
  const response = await api.get("/api/reservations", { params });
  return response.data;
};

export const fulfillReservation = async (id) => {
  const response = await api.put(`/api/reservations/${id}/fulfill`);
  return response.data;
};
