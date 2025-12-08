import http from './http.js';

// GET /api/v1/rooms -> list rooms
export const fetchRooms = async (params = {}) => {
  const res = await http.get('/rooms', { params });
  return res.data; // { success, total, data: [...] }
};

export const createRoom = async (payload) => {
  const res = await http.post('/rooms', payload);
  return res.data?.data || res.data;
};

export const updateRoom = async (id, payload) => {
  const res = await http.put(`/rooms/${id}`, payload);
  return res.data?.data || res.data;
};

export const deleteRoom = async (id) => {
  const res = await http.delete(`/rooms/${id}`);
  return res.data;
};

export const fetchRoomSeats = async (roomId) => {
  const res = await http.get(`/rooms/${roomId}/seats`);
  return res.data; // { success, data: seats }
};
