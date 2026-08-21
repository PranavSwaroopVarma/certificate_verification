import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Active Wi-Fi IP address for LAN communication
export const API_BASE_URL = 'http://10.69.184.88:8080/api';


/**
 * Resolves document URLs so mobile clients connect to the active backend server IP
 * instead of unresolvable localhost/127.0.0.1 addresses.
 */
export const getFullFileUrl = (url) => {
  if (!url) return null;
  const serverBase = API_BASE_URL.replace(/\/api\/?$/, '');
  if (url.startsWith('http://localhost:8080')) {
    return url.replace('http://localhost:8080', serverBase);
  }
  if (url.startsWith('http://127.0.0.1:8080')) {
    return url.replace('http://127.0.0.1:8080', serverBase);
  }
  if (url.startsWith('/')) {
    return `${serverBase}${url}`;
  }
  return url;
};

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;

