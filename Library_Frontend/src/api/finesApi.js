import api from "./client";

export const getMyFines = async () => {
  const response = await api.get("/api/fines/my");
  return response.data;
};

export const payFine = async (fineId) => {
  const response = await api.post(`/api/fines/${fineId}/pay`);
  return response.data;
};
