import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { QueryClientContext } from "@tanstack/react-query";
import api from "@/services/api";

interface AuthUser {
  userId: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  isHost: boolean;
  isAdult: boolean;
  currentStatus: string;
  hasGoogleProvider: boolean;
  hasEmailProvider: boolean;
  canChangeEmail: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {},
  refreshUser: async () => {},
});

const getServerMessage = (error: unknown): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const message = (error.response?.data as { message?: unknown } | undefined)?.message;
  return typeof message === "string" && message.trim() ? message.trim() : undefined;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const queryClient = useContext(QueryClientContext);
  const wasSignedInRef = useRef(false);

  const clearLocalSessionState = useCallback(() => {
    wasSignedInRef.current = false;
    setUser(null);
    queryClient?.clear();
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get("/Auth/Me");
      wasSignedInRef.current = Boolean(response.data);
      setUser(response.data);
    } catch (err: unknown) {
      clearLocalSessionState();
      throw err;
    }
  }, [clearLocalSessionState]);

  useEffect(() => {
    const initialize = async () => {
      try {
        await refreshUser();
      } catch {
        clearLocalSessionState();
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, [refreshUser, clearLocalSessionState]);

  useEffect(() => {
    const responseInterceptorManager = api.interceptors?.response;
    if (!responseInterceptorManager) return;

    const interceptorId = responseInterceptorManager.use(
      (response) => response,
      (error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          const url = String(error.config?.url ?? "").toLowerCase();
          const message = getServerMessage(error);
          const wasSignedIn = wasSignedInRef.current;

          if (!url.includes("/auth/login") && !url.includes("/auth/signup")) {
            clearLocalSessionState();

            if (wasSignedIn || (url.includes("/auth/me") && Boolean(message))) {
              navigateRef.current("/login", {
                replace: true,
                state: message ? { authError: message } : undefined,
              });
            }
          }
        }

        return Promise.reject(error);
      },
    );

    return () => {
      responseInterceptorManager.eject(interceptorId);
    };
  }, [clearLocalSessionState]);

  const signOut = async () => {
    try {
      await api.post("/Auth/Logout");
    } finally {
      clearLocalSessionState();
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
