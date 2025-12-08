import axios from 'axios';

// Gọi trực tiếp backend local khi dev
const BASE_URL = 'http://localhost:5000/api/v1';

let authGetter = null;

export const setAuthGetter = (fn) => {
  authGetter = fn;
};

const http = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

http.interceptors.request.use((config) => {
  if (authGetter) {
    const { token } = authGetter();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    // TODO: Nếu backend có refresh token, xử lý ở đây
    return Promise.reject(error);
  }
);

export default http;
