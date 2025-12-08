import http from './http.js';

export const getMembership = async (userId) => {
  const res = await http.get('/membership/me', { params: { userId } });
  return res.data;
};

export const getPointHistory = async (userId, params = {}) => {
  const res = await http.get('/membership/history', { params: { userId, ...params } });
  return res.data;
};

export const getMembershipOverviewAdmin = async () => {
  const res = await http.get('/membership/admin/overview');
  return res.data;
};

export const fetchMembershipTiers = async () => {
  const res = await http.get('/membership/admin/tiers');
  return res.data;
};

export const createMembershipTier = async (payload) => {
  const res = await http.post('/membership/admin/tiers', payload);
  return res.data;
};

export const updateMembershipTier = async (id, payload) => {
  const res = await http.put(`/membership/admin/tiers/${id}`, payload);
  return res.data;
};

export const deleteMembershipTier = async (id) => {
  const res = await http.delete(`/membership/admin/tiers/${id}`);
  return res.data;
};
