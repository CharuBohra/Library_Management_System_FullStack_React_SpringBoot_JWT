import api from "./client";

export const getSubscriptionPlans = async () => {
  const response = await api.get("/api/subscription-plans");
  return response.data;
};
