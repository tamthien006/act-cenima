import http from './http.js';

// GET /api/v1/schedules -> list schedules with filters
export const fetchSchedules = async (params = {}) => {
  const res = await http.get('/schedules', { params });
  return res.data; // { success, total, data: [...] }
};

export const createSchedule = async (payload) => {
  const res = await http.post('/schedules', payload);
  return res.data?.data || res.data;
};

export const updateSchedule = async (id, payload) => {
  const res = await http.put(`/schedules/${id}`, payload);
  return res.data?.data || res.data;
};

export const deleteSchedule = async (id) => {
  const res = await http.delete(`/schedules/${id}`);
  return res.data;
};

export const fetchScheduleSeats = async (id) => {
  const res = await http.get(`/schedules/${id}/seats`);
  return res.data;
};
