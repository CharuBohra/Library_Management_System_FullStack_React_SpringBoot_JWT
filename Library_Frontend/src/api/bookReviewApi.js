import api from "./client";

export const getBookReviews = async (bookId) => {
  const response = await api.get(`/api/reviews/book/${bookId}`);
  return response.data.content;
};

export const createReview = async (bookId, rating, title, reviewText) => {
  const response = await api.post("/api/reviews", {
    bookId,
    rating,
    title,
    reviewText,
  });
  return response.data;
};

export const updateReview = async (reviewId, rating, title, reviewText) => {
  const response = await api.put(`/api/reviews/${reviewId}`, {
    rating,
    title,
    reviewText,
  });
  return response.data;
};

export const deleteReview = async (reviewId) => {
  const response = await api.delete(`/api/reviews/${reviewId}`);
  return response.data;
};
