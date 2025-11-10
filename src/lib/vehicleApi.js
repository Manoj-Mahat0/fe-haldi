// src/lib/vehicleApi.js
import { API_URL } from './config.js';
import { getToken } from './auth.js';

// Helper function to make API requests with proper headers
async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const url = `${API_URL}${endpoint}`;
  const config = {
    ...options,
    headers
  };
  
  try {
    const response = await fetch(url, config);
    const text = await response.text();
    let data;
    
    try {
      data = text ? JSON.parse(text) : null;
    } catch (e) {
      data = text;
    }
    
    if (!response.ok) {
      const error = new Error(data?.detail || `Request failed: ${response.status}`);
      error.status = response.status;
      error.body = data;
      throw error;
    }
    
    return data;
  } catch (error) {
    console.error(`API request failed: ${endpoint}`, error);
    throw error;
  }
}

// Vehicle API functions
export async function getVehicles() {
  return await apiRequest('/vehicles');
}

export async function getDrivers() {
  const response = await apiRequest('/v2/drivers');
  // Extract drivers from the response structure
  return response?.data?.drivers || response || [];
}

export async function createVehicle(vehicleData) {
  return await apiRequest('/vehicles', {
    method: 'POST',
    body: JSON.stringify(vehicleData)
  });
}

export async function deleteVehicle(id) {
  return await apiRequest(`/vehicles/${id}`, {
    method: 'DELETE'
  });
}

export async function assignVehicleToDriver(driverId, vehicleId) {
  return await apiRequest(`/v2/drivers/${driverId}/assign-vehicle`, {
    method: 'POST',
    body: JSON.stringify({ vehicle_id: vehicleId })
  });
}