import http from './http.js';

// Admin: Lấy tất cả vé với filter tùy chọn
export const fetchTickets = async (params = {}) => {
  const res = await http.get('/tickets', { params });
  return res.data;
};

// Lấy vé của một user cụ thể (nếu cần lọc theo user)
export const fetchUserTickets = async (userId, params = {}) => {
  const res = await http.get(`/tickets/users/${userId}/tickets`, { params });
  return res.data;
};

// Hủy vé
export const cancelTicket = async (ticketId) => {
  const res = await http.put(`/tickets/${ticketId}/cancel`);
  return res.data;
};

// Admin: cập nhật trạng thái vé
export const updateTicketStatus = async (ticketId, status) => {
  const res = await http.put(`/tickets/${ticketId}/status`, { status });
  return res.data;
};

// Đổi ghế cho vé (admin hoặc chủ vé)
export const changeTicketSeats = async (ticketId, newSeats) => {
  const res = await http.put(`/tickets/${ticketId}/change-seats`, { newSeats });
  return res.data;
};

// Thêm combo vào vé
export const applyComboToTicket = async (ticketId, { comboId, quantity }) => {
  const res = await http.put(`/tickets/${ticketId}/apply-combo`, { comboId, quantity });
  return res.data;
};

// Đánh dấu đã thanh toán
export const markTicketPaid = async (ticketId, method = 'cash') => {
  const res = await http.put(`/tickets/${ticketId}/paid`, { method });
  return res.data;
};
