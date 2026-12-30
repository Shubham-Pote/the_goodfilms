import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authClient, type AppUser } from "@/lib/auth-client";

// Never let a hanging session request keep the app (or the opening sequence) waiting forever.
const SESSION_CHECK_TIMEOUT_MS = 6000;

type AuthContextValue = {
  user: AppUser | null;
  isPending: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending, error, refetch } = authClient.useSession();
  const [bootTimedOut, setBootTimedOut] = useState(false);

  useEffect(() => {
    if (!isPending) return;
    const timer = window.setTimeout(() => setBootTimedOut(true), SESSION_CHECK_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [isPending]);

  const pending = isPending && !bootTimedOut;

  const reload = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const signOut = useCallback(async () => {
    // Better Auth already refreshes its session atom on successful sign-out.
    const { error } = await authClient.signOut();
    if (error) throw new Error(error.message || "Sign-out failed.");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: (data?.user as AppUser | undefined) ?? null,
      isPending: pending,
      error: isPending && bootTimedOut ? "The server is taking longer than usual. Your session is still being checked."
        : error ? (error.message || "Could not check your session.") : null,
      refetch: reload,
      signOut,
    }),
    [data?.user, pending, isPending, bootTimedOut, error, reload, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
