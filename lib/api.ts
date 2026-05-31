import axios from "axios";
import { storage } from "./storage";

// Point to your deployed Next.js backend. Use your Vercel URL in production,
// or your local IP (e.g. http://192.168.x.x:3000) during development.
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(async (config) => {
  const token = await storage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      storage.clearAll();
    }
    return Promise.reject(err);
  },
);
