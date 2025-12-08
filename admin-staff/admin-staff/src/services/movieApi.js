import http from './http.js';

// GET /api/v1/movies -> http trả về response.data = { success, count, total, data: Movie[] }
export const fetchMovies = async (params = {}) => {
  const res = await http.get('/movies', { params });
  return res.data; // trả về body JSON
};

export const fetchMovieById = async (id) => {
  const res = await http.get(`/movies/${id}`);
  return res.data?.data || res.data;
};

export const createMovie = async (payload) => {
  const res = await http.post('/movies', payload);
  return res.data?.data || res.data;
};

export const updateMovie = async (id, payload) => {
  const res = await http.put(`/movies/${id}`, payload);
  return res.data?.data || res.data;
};

export const deleteMovie = async (id) => {
  const res = await http.delete(`/movies/${id}`);
  return res.data;
};
