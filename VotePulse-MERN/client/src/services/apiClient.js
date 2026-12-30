
import axios from 'axios';

// Central API client for VotePulse.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  withCredentials: true,
});

// Keep backend validation messages (including field errors) available to forms.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const body = error.response?.data;
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('votepulse:unauthorized'));
    }
    if (body && typeof body === 'object') {
      const backendError = body.error;
      error.backendMessage = body.message || backendError?.message || (typeof backendError === 'string' ? backendError : undefined);
      error.fieldErrors = body.fields || backendError?.fields || {};
    }
    return Promise.reject(error);
  },
);

export default apiClient;
