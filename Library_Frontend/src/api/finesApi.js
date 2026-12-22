import api from "./client";

export const getMyFines = async () => {
  const response = await api.get("/api/fines/my");
  return response.data;
};

export const payFine = async (fineId) => {
  const response = await api.post(`/api/fines/${fineId}/pay`);
  return response.data;
};

export const getAllFines = async (params) => {
  const response = await api.get("/api/fines", { params });
  return response.data;
};

export const waiveFine = async (body) => {
  const response = await api.post("/api/fines/waive", body);
  return response.data;
};
