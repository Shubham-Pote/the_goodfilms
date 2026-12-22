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

  // One-shot boot timer: it never restarts, so a session check that keeps
  // retrying or hanging can still never hold the UI hostage.
  useEffect(() => {
    const timer = window.setTimeout(() => setBootTimedOut(true), SESSION_CHECK_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Treat a session check that hangs past the timeout as "no session" so the
  // UI can move on to the sign-in screen instead of waiting forever.
  const pending = isPending && !bootTimedOut;

  const reload = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      await refetch();
    }
  }, [refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: (data?.user as AppUser | undefined) ?? null,
      isPending: pending,
      error: error ? (error.message || "Could not check your session.") : null,
      refetch: reload,
      signOut,
    }),
    [data?.user, pending, error, reload, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
