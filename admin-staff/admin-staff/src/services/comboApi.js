import http from './http.js';

// Lấy danh sách combo (admin)
export const fetchCombos = async (params = {}) => {
  const res = await http.get('/combos', { params });
  return res.data;
};

// Tạo combo mới
export const createCombo = async (payload) => {
  const res = await http.post('/combos', payload);
  return res.data;
};

// Cập nhật combo
export const updateCombo = async (id, payload) => {
  const res = await http.put(`/combos/${id}`, payload);
  return res.data;
};

// Xóa combo
export const deleteCombo = async (id) => {
  const res = await http.delete(`/combos/${id}`);
  return res.data;
};
