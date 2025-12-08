import http from './http.js';

// Lấy thống kê tổng quan (doanh thu, vé bán, đơn hàng) dùng logic staff
export const fetchOverviewStats = async (params = {}) => {
  const res = await http.get('/dashboard/revenue', { params });
  return res.data; // { success, data: { totalRevenue, ticketsSold, comboRevenue, ordersCount } }
};
