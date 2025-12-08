import http from './http.js';

// Lấy danh sách khuyến mãi (admin)
export const fetchPromotions = async (params = {}) => {
  const res = await http.get('/promotions', { params });
  return res.data;
};

// Lấy khuyến mãi active (public/admin)
export const fetchActivePromotions = async () => {
  const res = await http.get('/promotions/active');
  return res.data;
};

// Tạo khuyến mãi mới
export const createPromotion = async (payload) => {
  const res = await http.post('/promotions', payload);
  return res.data;
};

// Cập nhật khuyến mãi
export const updatePromotion = async (id, payload) => {
  const res = await http.put(`/promotions/${id}`, payload);
  return res.data;
};

// Xóa khuyến mãi
export const deletePromotion = async (id) => {
  const res = await http.delete(`/promotions/${id}`);
  return res.data;
};

// Validate mã khuyến mãi từ frontend (ví dụ khi nhập mã)
export const validatePromotionCode = async ({ code, userId, movieId, totalAmount }) => {
  const res = await http.get(`/promotions/validate/${encodeURIComponent(code)}`, {
    params: { userId, movieId, totalAmount }
  });
  return res.data;
};

// Thống kê sử dụng khuyến mãi
export const fetchPromotionStats = async (id) => {
  const res = await http.get(`/promotions/${id}/stats`);
  return res.data;
};
