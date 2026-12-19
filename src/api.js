const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event('session-expired'));
    }
    throw new Error(payload.message || 'The request could not be completed.');
  }
  return payload;
}
