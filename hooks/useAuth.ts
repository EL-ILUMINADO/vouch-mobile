import { useState, useEffect, useCallback } from "react";
import { storage } from "@/lib/storage";
import { api } from "@/lib/api";

export type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; userId: string; isVerified: boolean };

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    storage.getToken().then(async (token) => {
      if (!token) {
        setState({ status: "unauthenticated" });
        return;
      }
      const userId = await storage.getUserId();
      const isVerified = await storage.isVerified();
      if (userId) {
        setState({ status: "authenticated", userId, isVerified });
      } else {
        setState({ status: "unauthenticated" });
      }
    });
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      try {
        const { data } = await api.post("/api/mobile/auth/login", {
          email,
          password,
        });
        await storage.setToken(data.token);
        await storage.setUserId(data.userId);
        await storage.setVerified(data.isVerified);
        setState({
          status: "authenticated",
          userId: data.userId,
          isVerified: data.isVerified,
        });
        return {};
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { error?: string } } })?.response?.data
            ?.error ?? "Login failed. Try again.";
        return { error: msg };
      }
    },
    [],
  );

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      name: string;
      university: string;
      department: string;
      level: string;
      vouchCode: string;
    }): Promise<{ error?: string }> => {
      try {
        const { data } = await api.post("/api/mobile/auth/register", payload);
        await storage.setToken(data.token);
        await storage.setUserId(data.userId);
        await storage.setVerified(false);
        setState({
          status: "authenticated",
          userId: data.userId,
          isVerified: false,
        });
        return {};
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { error?: string } } })?.response?.data
            ?.error ?? "Registration failed. Try again.";
        return { error: msg };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    await storage.clearAll();
    setState({ status: "unauthenticated" });
  }, []);

  return { state, login, register, logout };
}
