// src/lib/config.js

// Use environment variable for API host, with fallbacks
const env = import.meta.env?.VITE_ENV || 'staging';

let API_HOST_VALUE;
if (env === 'production') {
  // Use VITE_API_HOST from .env, or the hardcoded production URL as a final fallback.
  API_HOST_VALUE = import.meta.env?.VITE_API_HOST || 'https://be.haldiram.knocknockindia.com';
} else {
  // Default to staging/local development
  // This value is correct if you are developing locally without VITE_API_HOST set.
  API_HOST_VALUE = import.meta.env?.VITE_API_HOST || 'http://127.0.0.1:8018';
}

console.log('API Configuration:', { API_HOST_VALUE, env });

// Export API_HOST as a constant
export const API_HOST = API_HOST_VALUE;

// Base path for your API
export const API_BASE = "/api";

// Full API root
export const API_URL = `${API_HOST}${API_BASE}`;

console.log('Full API URL:', API_URL);