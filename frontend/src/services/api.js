import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

// Mã PIN gia đình (nếu server yêu cầu) được lưu trên thiết bị để không phải nhập lại.
const PIN_STORAGE_KEY = 'comay_app_pin';

export function getStoredPin() {
  try {
    return window.localStorage.getItem(PIN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function storePin(pin) {
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, pin);
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn dùng được trong phiên hiện tại qua header mặc định.
  }
  apiClient.defaults.headers.common['X-App-Pin'] = pin;
}

apiClient.interceptors.request.use((config) => {
  const pin = getStoredPin();
  if (pin && !config.headers['X-App-Pin']) {
    config.headers['X-App-Pin'] = pin;
  }
  return config;
});

export async function fetchAuthStatus() {
  const response = await apiClient.get('/api/auth/status');
  return response.data;
}

export async function checkPin(pin) {
  await apiClient.get('/api/auth/check', { headers: { 'X-App-Pin': pin } });
  return true;
}

export async function startChatSession(userId = 1, mode = 'ask_homework') {
  const response = await apiClient.post('/api/chat/start', {
    user_id: userId,
    mode,
  });
  return response.data;
}

export async function sendChatMessage({ sessionId, sessionToken, text, imageFile }) {
  const formData = new FormData();
  formData.append('session_id', String(sessionId));
  formData.append('session_token', sessionToken || '');
  formData.append('text', text || '');
  if (imageFile) {
    formData.append('image', imageFile);
  }

  const response = await apiClient.post('/api/chat/send', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function fetchDashboard(userId = 1) {
  const response = await apiClient.get(`/api/dashboard/${userId}`);
  return response.data;
}

export async function savePractice(chapterId, results) {
  const response = await apiClient.post(`/api/practice/${chapterId}`, { results });
  return response.data;
}

export async function triggerParentReport({ sessionId, sessionToken }) {
  const response = await apiClient.post('/api/reports/trigger', {
    session_id: sessionId,
    session_token: sessionToken,
  });
  return response.data;
}

export async function sendTelegramTest() {
  const response = await apiClient.post('/api/reports/telegram-test');
  return response.data;
}

export async function fetchParentOverview(userId = 1) {
  const response = await apiClient.get('/api/parent/overview', { params: { user_id: userId } });
  return response.data;
}

export async function fetchParentSessionDetail(sessionId) {
  const response = await apiClient.get(`/api/parent/sessions/${sessionId}`);
  return response.data;
}

export async function toggleMistakeResolved(mistakeId) {
  const response = await apiClient.post(`/api/parent/mistakes/${mistakeId}/toggle`);
  return response.data;
}

export async function fetchHomeworks(includeCompleted = false, userId = 1) {
  const response = await apiClient.get('/api/parent/homework', {
    params: { include_completed: includeCompleted, user_id: userId },
  });
  return response.data;
}

export async function createHomework({ title = '', instruction = '', imageFile = null, userId = 1 }) {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('instruction', instruction);
  formData.append('user_id', String(userId));
  if (imageFile) {
    formData.append('image', imageFile);
  }
  const response = await apiClient.post('/api/parent/homework', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function toggleHomeworkComplete(homeworkId) {
  const response = await apiClient.post(`/api/parent/homework/${homeworkId}/complete`);
  return response.data;
}

export async function deleteHomework(homeworkId) {
  const response = await apiClient.delete(`/api/parent/homework/${homeworkId}`);
  return response.data;
}
