import http, { setAuthGetter } from './http.js';

export const initAuthGetter = (getter) => {
  setAuthGetter(getter);
};

// Backend mounts userRoutes at /api/v1/auth
// -> POST /api/v1/auth/login
export const loginApi = async ({ email, password }) => {
  const res = await http.post('/auth/login', { email, password });
  return res.data;
};

// -> GET /api/v1/auth/me
export const getProfileApi = async () => {
  const res = await http.get('/auth/me');
  return res.data?.user || res.data;
};
