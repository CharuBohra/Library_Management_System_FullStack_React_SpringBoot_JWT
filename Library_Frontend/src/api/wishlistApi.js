import api from "./client";

export const getMyWishlist = async (params) => {
  const response = await api.get("/api/wishlist/my", { params });
  return response.data.content;
};

export const getWishlistCount = async (params) => {
  const response = await api.get("/api/wishlist/my", { params });
  return response.data.totalElements;
};

export const addToWishlist = async (bookId) => {
  const response = await api.post(`/api/wishlist/add/${bookId}`);
  return response.data;
};

export const removeFromWishlist = async (bookId) => {
  const response = await api.delete(`/api/wishlist/remove/${bookId}`);
  return response.data;
};

export const isInWishlist = async (bookId) => {
  const response = await api.get(`/api/wishlist/contains/${bookId}`);
  return response.data;
};
