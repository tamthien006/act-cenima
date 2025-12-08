import http from './http.js';

export const fetchStaffStats = async ({ from, to, cinemaId } = {}) => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  if (cinemaId) params.cinemaId = cinemaId;
  const res = await http.get('/staff/stats', { params });
  return res.data?.data || res.data;
};

export const fetchTodaySchedules = async ({ cinemaId } = {}) => {
  const params = {};
  if (cinemaId) params.cinemaId = cinemaId;
  const res = await http.get('/staff/schedules/today', { params });
  return res.data?.data || res.data;
};

export const fetchStaffSchedules = async (params = {}) => {
  const res = await http.get('/staff/schedules', { params });
  // API returns { success, total, currentPage, data }
  return res.data?.data || res.data;
};

export const fetchStaffTrends = async ({ from, to, cinemaId } = {}) => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  if (cinemaId) params.cinemaId = cinemaId;
  const res = await http.get('/staff/stats/trends', { params });
  return res.data?.data || res.data;
};
