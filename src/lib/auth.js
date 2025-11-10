// src/lib/auth.js
import { API_URL } from './config.js';

export function getToken() {
  return localStorage.getItem("access_token");
}

export function setToken(token) {
  if (token) localStorage.setItem("access_token", token);
  else localStorage.removeItem("access_token");
}

export function clearAuth() {
  localStorage.removeItem("access_token");
}

// wrapper for fetch that sets Authorization header if token available
export async function authFetch(path, opts = {}) {
  const token = getToken();
  const headers = opts.headers ? { ...opts.headers } : {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  
  // Set Content-Type only if not explicitly set (e.g., in a request with a FormData body)
  if (!headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
  }

  const fullUrl = `${API_URL}${path}`;
  console.log('authFetch request:', fullUrl, opts);

  const res = await fetch(fullUrl, { ...opts, headers });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = text;
  }
  
  // Log response for debugging
  console.log('authFetch response:', fullUrl, res.status, data);
  
  if (!res.ok) {
    const err = new Error(data?.detail || `Request failed: ${res.status}`);
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

// Specialized wrapper for file uploads (Content-Type header is omitted here for FormData)
export async function authFetchFile(path, formData, opts = {}) {
  const token = getToken();
  const headers = opts.headers ? { ...opts.headers } : {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  // NOTE: Do not set Content-Type for file uploads with FormData,
  // as the browser must set the correct 'multipart/form-data' boundary.

  const fullUrl = `${API_URL}${path}`;
  console.log('authFetchFile request:', fullUrl);

  const res = await fetch(fullUrl, {
    method: "POST",
    headers,
    body: formData,
    ...opts
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = text;
  }
  
  // Log response for debugging
  console.log('authFetchFile response:', fullUrl, res.status, data);
  
  if (!res.ok) {
    const err = new Error(data?.detail || `Request failed: ${res.status}`);
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

// login: returns { access_token, token_type } on success
export async function loginRequest(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  
  const txt = await res.text();
  let data;
  try { data = JSON.parse(txt); } catch { data = txt; }
  
  // Log response for debugging
  console.log('loginRequest response:', res.status, data);
  
  if (!res.ok) {
    const err = new Error(data?.detail || `Login failed: ${res.status}`);
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

// get current user using token
export async function meRequest() {
  return await authFetch("/auth/me", { method: "GET" });
}