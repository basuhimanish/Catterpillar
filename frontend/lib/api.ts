const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// Fetch all machines
export async function fetchMachines() {
  const res = await fetch(`${API_URL}/machines`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch machines");
  return res.json();
}

// Fetch all rentals
export async function fetchRentals() {
  const res = await fetch(`${API_URL}/rentals`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch rentals");
  return res.json();
}
