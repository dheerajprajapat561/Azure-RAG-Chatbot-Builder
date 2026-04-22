"use client";

import { createContext, useContext, useEffect, useState } from "react";

type AuthUser = {
  id: string;
  email: string;
  name: string;
  avatar?: string;
};

type AuthResponse = {
  success: boolean;
  data?: {
    token?: string;
    user?: AuthUser;
  };
  error?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => void;
};

const AUTH_STORAGE_KEY = "document-bot-auth-token";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function parseResponse(response: Response): Promise<AuthResponse> {
  const payload = (await response.json()) as AuthResponse;

  if (!response.ok) {
    throw new Error(payload.error || "Authentication request failed");
  }

  return payload;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = window.localStorage.getItem(AUTH_STORAGE_KEY);

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    setToken(storedToken);

    void fetch("/api/v1/auth/me", {
      headers: {
        Authorization: `Bearer ${storedToken}`,
      },
    })
      .then(parseResponse)
      .then((payload) => {
        setUser(payload.data?.user ?? null);
      })
      .catch(() => {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const persistSession = (nextToken: string, nextUser: AuthUser) => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const signIn = async ({ email, password }: { email: string; password: string }) => {
    const response = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const payload = await parseResponse(response);
    const nextToken = payload.data?.token;
    const nextUser = payload.data?.user;

    if (!nextToken || !nextUser) {
      throw new Error("Invalid authentication response");
    }

    persistSession(nextToken, nextUser);
  };

  const signUp = async ({ name, email, password }: { name: string; email: string; password: string }) => {
    const response = await fetch("/api/v1/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    const payload = await parseResponse(response);
    const nextToken = payload.data?.token;
    const nextUser = payload.data?.user;

    if (!nextToken || !nextUser) {
      throw new Error("Invalid registration response");
    }

    persistSession(nextToken, nextUser);
  };

  const signOut = () => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: Boolean(user && token),
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}