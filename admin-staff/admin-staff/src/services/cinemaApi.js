import http from './http.js';

// GET /api/v1/cinemas
export const fetchCinemas = async (params = {}) => {
  const res = await http.get('/cinemas', { params });
  return res.data; // { success, total, data: [...] }
};

export const createCinema = async (payload) => {
  const res = await http.post('/cinemas', payload);
  return res.data?.data || res.data;
};

export const updateCinema = async (id, payload) => {
  const res = await http.put(`/cinemas/${id}`, payload);
  return res.data?.data || res.data;
};

export const deleteCinema = async (id) => {
  const res = await http.delete(`/cinemas/${id}`);
  return res.data;
};
