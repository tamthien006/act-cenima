import http from './http.js';

// Admin: lấy tất cả báo cáo hỗ trợ
export const fetchSupportRequests = async () => {
  const res = await http.get('/support/admin');
  return res.data;
};

// Admin: gửi phản hồi cho một báo cáo
export const replySupportRequest = async (id, message) => {
  const res = await http.post(`/support/${id}/reply`, { message });
  return res.data;
};
