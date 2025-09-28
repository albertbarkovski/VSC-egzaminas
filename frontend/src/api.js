const BASE_URL = "http://localhost:3000";

let token = null;
export function setToken(t) {
  token = t;
}
function authHeaders() {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Auth
export async function login(email) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Login failed");
  return data; // { token, user }
}

// Equipment
export async function fetchEquipment(role) {
  const url = role === "admin" ? "/api/equipment/all" : "/api/equipment";
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { ...authHeaders() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch equipment");
  return data;
}
export async function createEquipment(payload) {
  const res = await fetch(`${BASE_URL}/api/equipment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(payload), // { name, desc, status? }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to create equipment");
  return data;
}
export async function updateEquipment(id, patch) {
  const res = await fetch(`${BASE_URL}/api/equipment/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(patch), // { name?, desc?, status? }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to update equipment");
  return data;
}
export async function deleteEquipment(id) {
  const res = await fetch(`${BASE_URL}/api/equipment/${id}`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to delete equipment");
  return data;
}

// Reservations
export async function createReservation(payload) {
  const res = await fetch(`${BASE_URL}/api/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(payload), // { equipmentId, start, end }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to reserve");
  return data;
}
export async function fetchMyReservations() {
  const res = await fetch(`${BASE_URL}/api/reservations/mine`, {
    headers: { ...authHeaders() },
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error(data.message || "Failed to fetch my reservations");
  return data;
}
export async function fetchAllReservations() {
  const res = await fetch(`${BASE_URL}/api/reservations`, {
    headers: { ...authHeaders() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to fetch reservations");
  return data;
}
export async function setReservationStatus(id, status) {
  const res = await fetch(`${BASE_URL}/api/reservations/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to change status");
  return data;
}
export async function cancelReservation(id) {
  const res = await fetch(`${BASE_URL}/api/reservations/${id}`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to cancel");
  return data;
}
export async function deleteReservation(id) {
  // admin deletes any reservation
  const res = await fetch(`${BASE_URL}/api/reservations/${id}`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to delete reservation");
  return data;
}
