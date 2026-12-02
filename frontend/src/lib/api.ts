import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(err: unknown, fallback = "Xatolik yuz berdi."): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error;
    if (typeof msg === "string" && msg.trim()) {
      return msg;
    }
    if (err.code === "ERR_NETWORK") {
      return "Server bilan aloqa uzildi. Internet yoki backend holatini tekshiring.";
    }
  }
  return fallback;
}
