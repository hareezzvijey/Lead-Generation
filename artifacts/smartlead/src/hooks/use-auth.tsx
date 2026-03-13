import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, LoginRequest, LoginResponse } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { login as apiLogin, logout as apiLogout } from "@workspace/api-client-react";

interface AuthState {
  user: User | null;
  token: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_STORAGE_KEY = "smartlead_auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const [authState, setAuthState] = useState<AuthState>(() => {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error("Failed to parse auth state", e);
    }
    return { user: null, token: null };
  });

  useEffect(() => {
    if (authState.user && authState.token) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [authState]);

  const login = async (credentials: LoginRequest) => {
    try {
      // Use the raw fetch function from generated client since we are managing state manually
      const response = await apiLogin(credentials);
      setAuthState({
        user: response.user,
        token: response.token,
      });
      setLocation("/dashboard");
    } catch (error) {
      console.error("Login failed", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      console.warn("Logout API failed, clearing local state anyway", e);
    }
    setAuthState({ user: null, token: null });
    setLocation("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user: authState.user,
        token: authState.token,
        isAuthenticated: !!authState.token,
        isAdmin: authState.user?.role === "admin",
        login,
        logout,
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
