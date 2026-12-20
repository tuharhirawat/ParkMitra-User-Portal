import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

export function getErrorMessage(error: unknown): string {
  const e = error as { response?: { data?: { message?: unknown } } } | null | undefined;
  const message = e?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;
  if (!e?.response) return "Can't reach the server. Check your connection and try again.";
  return "Something went wrong. Please try again.";
}

export default api;