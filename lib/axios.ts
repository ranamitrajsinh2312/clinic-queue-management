import axios from 'axios';
import { clearAuthSession, getToken, isTokenExpired } from './auth';

const BASE_URL = 'https://cmsback.sampaarsh.cloud';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token && !isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      clearAuthSession();
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);
