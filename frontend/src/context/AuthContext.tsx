import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { User } from "../types/api";

export interface TelegramAuthPayload {
  id: number | string;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  googleEnabled: boolean;
  googleClientId: string | null;
  telegramEnabled: boolean;
  telegramBotUsername: string | null;
  refreshUser: () => Promise<void>;
  loginWithGoogleCredential: (credential: string) => Promise<User>;
  loginWithTelegram: (tgData: TelegramAuthPayload) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramBotUsername, setTelegramBotUsername] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    try {
      const [cfgRes, meRes] = await Promise.allSettled([
        api.get<{
          googleEnabled: boolean;
          googleClientId: string | null;
          telegramEnabled?: boolean;
          telegramBotUsername?: string | null;
        }>("/auth/config"),
        api.get<{ user: User }>("/auth/me"),
      ]);

      if (cfgRes.status === "fulfilled") {
        setGoogleEnabled(cfgRes.value.data.googleEnabled);
        setGoogleClientId(cfgRes.value.data.googleClientId);
        setTelegramEnabled(Boolean(cfgRes.value.data.telegramEnabled));
        setTelegramBotUsername(cfgRes.value.data.telegramBotUsername || null);
      }

      if (meRes.status === "fulfilled") {
        setUser(meRes.value.data.user);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const loginWithGoogleCredential = async (credential: string): Promise<User> => {
    const res = await api.post<{ user: User }>("/auth/google", { credential });
    setUser(res.data.user);
    return res.data.user;
  };

  const loginWithTelegram = async (tgData: TelegramAuthPayload): Promise<User> => {
    const res = await api.post<{ user: User }>("/auth/telegram", tgData);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    await api.post("/auth/logout");
    window.google?.accounts?.id?.disableAutoSelect?.();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        googleEnabled,
        googleClientId,
        telegramEnabled,
        telegramBotUsername,
        refreshUser,
        loginWithGoogleCredential,
        loginWithTelegram,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
