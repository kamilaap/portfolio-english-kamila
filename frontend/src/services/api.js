export const API_URL =
  import.meta.env.VITE_API_URL || "https://portfolio-english-kamila.vercel.app";

export const apiRequest = async (path, options = {}) => {
  const token = localStorage.getItem("admin_token");
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed.");
  }
  return data;
};

export const getItems = (type) => apiRequest(`/api/${type}`);

// URL lengkap (Cloudinary) dipakai apa adanya; path lokal ditempel API_URL
export const assetUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};