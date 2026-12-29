export const categories = ["Tech", "Arts", "Sports", "Career", "Community"];
export const instant = (e) => Date.parse(e.eventDate + "+05:30");
export async function api(path, method = "GET", body) {
  const token = JSON.parse(sessionStorage.getItem("session"))?.token;
  const r = await fetch((import.meta.env.VITE_API_URL || "") + path, {
    method,
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      ...(body && { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(180000),
  });
  if (r.status === 204) return;
  if (r.ok && path.endsWith(".csv")) return r.blob();
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401 && token) {
      sessionStorage.clear();
      location.assign("/login");
    }
    throw Error(
      data?.detail ||
        {
          401: "Incorrect email or password",
          403: "Action unavailable for this account",
          409: "Booking conflict",
        }[r.status] ||
        "Service unavailable. Try again.",
    );
  }
  if (!data) throw Error("Could not load data. Check API configuration.");
  return data;
}
