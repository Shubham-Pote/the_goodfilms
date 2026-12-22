import { createContext, useCallback, useContext, useMemo } from "react";
import { authClient, type AppUser } from "@/lib/auth-client";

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
      isPending,
      error: error ? (error.message || "Could not check your session.") : null,
      refetch: reload,
      signOut,
    }),
    [data?.user, isPending, error, reload, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
