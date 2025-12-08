import http from './http.js';

export const fetchVouchers = async (params = {}) => {
  const res = await http.get('/vouchers', { params });
  return res.data;
};

export const createVoucher = async (payload) => {
  const res = await http.post('/vouchers', payload);
  return res.data;
};

export const updateVoucher = async (id, payload) => {
  const res = await http.put(`/vouchers/${id}`, payload);
  return res.data;
};

export const deleteVoucher = async (id) => {
  const res = await http.delete(`/vouchers/${id}`);
  return res.data;
};
