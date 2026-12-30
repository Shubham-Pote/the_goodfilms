import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { AuthLayout, GoogleSignInButton } from "./Login";

/**
 * Username-only accounts keep working without an inbox. The reserved
 * .invalid domain can never receive mail and is flagged by the API as a
 * placeholder; users can connect Google later from Profile.
 */
function placeholderEmail(username: string): string {
  const suffix = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
  const safeName = username.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "user";
  return `${safeName}-${suffix}@users.invalid`;
}

export function SignUp() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState("Male");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSignup(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { error: signUpError } = await authClient.signUp.email({
        email: placeholderEmail(username),
        password,
        name: username,
        username,
        ...( { gender } as Record<string, unknown> ),
      } as Parameters<typeof authClient.signUp.email>[0]);

      if (signUpError) {
        const message = signUpError.message || "";
        if (/already|taken|exists/i.test(message)) {
          throw new Error("That username is already taken.");
        }
        if (/password/i.test(message)) {
          throw new Error("Password must be at least 6 characters.");
        }
        if (/username/i.test(message)) {
          throw new Error("Usernames are 3–30 characters using letters, numbers, underscores or dots.");
        }
        throw new Error(message || "Signup failed");
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof TypeError ? "Couldn't reach the sign-up service. Please try again." : err instanceof Error ? err.message : "Signup failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Create an account.</h1>
      <form onSubmit={handleSignup} aria-busy={saving}>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <div className="grid gap-2">
          <Label htmlFor="username">Username</Label>
          <Input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" title="Use letters, numbers, underscores or dots." />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" autoComplete="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="gender">Gender</Label>
          <select id="gender" value={gender} onChange={(event) => setGender(event.target.value)} className="rounded-md border border-input px-3 text-sm">
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>
        <Button type="submit" disabled={saving}>{saving ? "Creating account…" : "Create account"}</Button>
      </form>
      <div className="auth-divider"><span>or</span></div>
      <GoogleSignInButton label="Sign up with Google" />
      <p className="auth-switch">Already have an account? <Link to="/login" state={location.state}>Sign in</Link></p>
    </AuthLayout>
  );
}
