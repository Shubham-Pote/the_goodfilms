import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { appUrl } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthProvider";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-main">
        <Brand />
        <div className="auth-form">{children}</div>
        <div className="auth-foot">Movies, series & live events</div>
      </div>
      <div className="auth-art" aria-hidden="true">
        <img src="https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=85&w=1500&auto=format&fit=crop" alt="" />
      </div>
    </main>
  );
}

export function GoogleSignInButton({ label = "Continue with Google" }: { label?: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogle() {
    setError("");
    setIsLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: appUrl("/"),
        newUserCallbackURL: appUrl("/profile"),
        errorCallbackURL: appUrl("/login"),
      });
      if (result.error) {
        setError(result.error.message || "Google sign-in is not available right now.");
        setIsLoading(false);
      }
    } catch {
      setError("Couldn't reach the sign-in service. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="google-signin">
      <Button type="button" variant="outline" onClick={handleGoogle} disabled={isLoading}>
        <GoogleMark />
        {isLoading ? "Opening Google…" : label}
      </Button>
      {error && <p role="alert" className="auth-error">{error}</p>}
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z" />
      <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1a5.9 5.9 0 0 1-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.3-2.5Z" />
      <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6A5.9 5.9 0 0 1 12 6Z" />
    </svg>
  );
}

function AuthErrorParam({ message }: { message: string }) {
  return (
    <p role="alert" className="auth-error">
      {message}
    </p>
  );
}

function rememberedUsername() {
  try {
    return localStorage.getItem("remembered_username") || "";
  } catch {
    return "";
  }
}

export function Login() {
  const { error: sessionError } = useAuth();
  const [username, setUsername] = useState(rememberedUsername);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(!!username);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const from = (location.state as { from?: string } | null)?.from;
  const returnTo = from && from.startsWith("/") && !from.startsWith("//") ? from : "/";

  useEffect(() => {
    const callbackError = searchParams.get("error");
    if (!callbackError) return;
    if (callbackError === "account_not_linked" || callbackError === "account_already_linked_to_different_user") {
      setError("That Google account is already associated with an account. Use your original sign-in method.");
    } else {
      setError("Google sign-in could not be completed. Please try again.");
    }
    const next = new URLSearchParams(searchParams);
    next.delete("error");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const { error: signInError } = await authClient.signIn.username({
        username,
        password,
        rememberMe: remember,
      });
      if (signInError) {
        const message = signInError.message || "";
        if (/invalid|not found|credential/i.test(message) || signInError.status === 401 || signInError.status === 400) {
          throw new Error("Invalid username or password.");
        }
        throw new Error(message || "Sign-in failed. Please try again.");
      }
      try {
        if (remember) localStorage.setItem("remembered_username", username);
        else localStorage.removeItem("remembered_username");
      } catch {
        // Saving the username is optional after a successful sign-in.
      }
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(err instanceof TypeError ? "Couldn't reach the sign-in service. Please try again." : err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Sign in</h1>
      <form onSubmit={handleLogin} aria-busy={isLoading}>
        {(error || sessionError) && <AuthErrorParam message={error || "Couldn't check your session. You can try signing in again."} />}
        <div className="grid gap-2">
          <Label htmlFor="username">Username</Label>
          <Input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input id="password" autoComplete="current-password" type={showPassword ? "text" : "password"}
              value={password} onChange={(event) => setPassword(event.target.value)} className="pr-14" required />
            <Button variant="ghost" size="icon" type="button" className="absolute inset-y-0 right-0 my-auto size-11"
              aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </Button>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm py-1">
          <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember my username
        </label>
        <Button type="submit" disabled={isLoading}>{isLoading ? "Signing in…" : "Sign in"} <ArrowRight /></Button>
      </form>
      <div className="auth-divider"><span>or</span></div>
      <GoogleSignInButton />
      <p className="auth-switch">New here? <Link to="/signup" state={location.state}>Create an account</Link></p>
    </AuthLayout>
  );
}
