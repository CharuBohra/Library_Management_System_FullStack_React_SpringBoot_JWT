import api from "./client";

export const getActiveSubscription = async () => {
  try {
    const response = await api.get("/api/subscriptions/active");
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

export const subscribe = async (planId) => {
  const response = await api.post("/api/subscriptions/subscribe", { planId });
  return response.data;
};

export const cancelSubscription = async (subscriptionId, reason) => {
  const response = await api.post(
    `/api/subscriptions/${subscriptionId}/cancel`,
    null,
    { params: { reason } },
  );
  return response.data;
};

export const getAllSubscriptions = async (params) => {
  const response = await api.get("/api/subscriptions", { params });
  return response.data;
};
