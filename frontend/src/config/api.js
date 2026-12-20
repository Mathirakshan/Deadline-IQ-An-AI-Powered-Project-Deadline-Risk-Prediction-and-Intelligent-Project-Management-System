const rawUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Normalize trailing slashes so `${API_BASE_URL}/projects` never produces double slashes
export const API_BASE_URL = rawUrl.replace(/\/+$/, '');
