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

const DEFAULT_BLOCKED_MESSAGE = "Your account has been blocked. Please contact support.";

const getErrorPayload = (error: unknown) => {
  if (!axios.isAxiosError(error)) return null;
  const data = error.response?.data as
    | { errorCode?: unknown; error?: unknown; message?: unknown }
    | undefined;
  return {
    status: error.response?.status,
    errorCode: data?.errorCode ?? data?.error,
    message:
      typeof data?.message === "string" && data.message.trim()
        ? data.message.trim()
        : undefined,
  };
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const queryClient = useContext(QueryClientContext);
  const wasSignedInRef = useRef(false);
  const checkingMeRef = useRef(false);

  const clearLocalSessionState = useCallback(() => {
    wasSignedInRef.current = false;
    setUser(null);
    queryClient?.clear();
  }, [queryClient]);

  const handleBlockedAccount = useCallback(
    (message?: string) => {
      clearLocalSessionState();
      navigateRef.current("/login", {
        replace: true,
        state: { authError: message || DEFAULT_BLOCKED_MESSAGE },
      });
    },
    [clearLocalSessionState],
  );

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get("/Auth/Me");
      wasSignedInRef.current = Boolean(response.data);
      setUser(response.data);
    } catch (err: unknown) {
      const payload = getErrorPayload(err);
      const wasSignedIn = wasSignedInRef.current;

      if (payload?.status === 403 && payload.errorCode === "ACCOUNT_BLOCKED") {
        handleBlockedAccount(payload.message);
        throw err;
      }

      clearLocalSessionState();
      if (payload?.status === 401 && wasSignedIn) {
        return;
      }
      throw err;
    }
  }, [clearLocalSessionState, handleBlockedAccount]);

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
      async (error: unknown) => {
        if (axios.isAxiosError(error)) {
          const url = String(error.config?.url ?? "").toLowerCase();
          const payload = getErrorPayload(error);

          if (
            payload?.status === 403 &&
            payload.errorCode === "ACCOUNT_BLOCKED" &&
            (url.includes("/auth/me") || url.includes("/auth/establishsession"))
          ) {
            handleBlockedAccount(payload.message);
            return Promise.reject(error);
          }

          if (payload?.status === 401) {
            if (url.includes("/auth/me")) {
              if (wasSignedInRef.current) {
                clearLocalSessionState();
              }
            } else if (
              wasSignedInRef.current &&
              !url.includes("/auth/login") &&
              !url.includes("/auth/signup") &&
              !url.includes("/auth/logout") &&
              !url.includes("/auth/establishsession") &&
              !checkingMeRef.current
            ) {
              checkingMeRef.current = true;
              try {
                await refreshUser();
              } catch {
                // Handled inside refreshUser
              } finally {
                checkingMeRef.current = false;
              }
            }
          }
        }

        return Promise.reject(error);
      },
    );

    return () => {
      responseInterceptorManager.eject(interceptorId);
    };
  }, [clearLocalSessionState, handleBlockedAccount, refreshUser]);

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
