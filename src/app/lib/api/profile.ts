const API_BASE = "http://localhost:5000/api"; // your backend URL

export async function getProfile(id: number, token?: string) {
  const res = await fetch(`${API_BASE}/profile/${id}`, {
    headers: {
      "Authorization": token ? `Bearer ${token}` : "",
    },
  });

  if (!res.ok) throw new Error("Failed to load profile");
  return res.json();
}

export async function updateProfile(id: number, data: FormData, token?: string) {
  const res = await fetch(`${API_BASE}/profile/${id}`, {
    method: "PUT",
    headers: {
      "Authorization": token ? `Bearer ${token}` : "",
    },
    body: data,
  });

  if (!res.ok) throw new Error("Failed to update profile");
  return res.json();
}
