export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const apiRequest = async (path, options = {}) => {
  const token = localStorage.getItem("admin_token");
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
};
export const getItems = (type) => apiRequest(`/api/${type}`);
