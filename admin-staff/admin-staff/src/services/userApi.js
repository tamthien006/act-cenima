import http from './http.js';

// NOTE: userRoutes được mount tại /api/v1/auth trong server.js

// Lấy danh sách tất cả user (chỉ admin)
export const fetchUsers = async () => {
  const res = await http.get('/auth');
  return res.data;
};

// Cập nhật user (tên, email, role, phone)
export const updateUser = async (id, payload) => {
  const res = await http.put(`/auth/${id}`, payload);
  return res.data;
};

// Ban / xóa user (admin) với lý do
export const deleteUser = async (id, reason) => {
  const res = await http.delete(`/auth/${id}`, {
    data: reason ? { reason } : {}
  });
  return res.data;
};

// Tạo nhân viên (staff)
export const createStaff = async (payload) => {
  const res = await http.post('/auth/staff', payload);
  return res.data;
};

// Lấy danh sách staff
export const fetchStaff = async () => {
  const res = await http.get('/auth/staff');
  return res.data;
};

// Cập nhật staff (tên, phone, quyền, isActive)
export const updateStaff = async (id, payload) => {
  const res = await http.put(`/auth/staff/${id}`, payload);
  return res.data;
};

// Khóa / mở khóa staff
export const toggleStaffActive = async (id) => {
  const res = await http.put(`/auth/staff/${id}/lock`);
  return res.data;
};
