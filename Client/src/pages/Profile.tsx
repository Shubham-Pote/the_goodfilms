import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, KeyRound, Link2, LogOut, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiUrl, appUrl, readError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthProvider";
import { UserAvatar } from "@/components/UserAvatar";

type ProfileUser = {
  id: string;
  name: string;
  email: string | null;
  emailVerified: boolean;
  emailIsPlaceholder: boolean;
  username: string | null;
  displayUsername: string | null;
  profilePicture: string | null;
  description: string | null;
  gender: string | null;
  role: string;
  createdAt: string;
};

type ProfileData = {
  user: ProfileUser;
  methods: { hasPassword: boolean; googleConnected: boolean };
};

type Notice = { kind: "success" | "error"; text: string } | null;

function NoticeText({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p role={notice.kind === "error" ? "alert" : "status"} className={notice.kind === "error" ? "profile-notice profile-notice-error" : "profile-notice"}>
      {notice.text}
    </p>
  );
}

export function Profile() {
  const { signOut, refetch } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [gender, setGender] = useState("");
  const [detailsNotice, setDetailsNotice] = useState<Notice>(null);
  const [savingDetails, setSavingDetails] = useState(false);

  const [emailInput, setEmailInput] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailNotice, setEmailNotice] = useState<Notice>(null);
  const [savingEmail, setSavingEmail] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<Notice>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [linking, setLinking] = useState(false);
  const [linkNotice, setLinkNotice] = useState<Notice>(null);

  const applyProfile = useCallback((data: ProfileData) => {
    setProfile(data);
    setName(data.user.name ?? "");
    setDescription(data.user.description ?? "");
    setGender(data.user.gender ?? "");
  }, []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch(apiUrl("/api/profile"), { credentials: "include" });
      if (!response.ok) {
        throw new Error(await readError(response, "Could not load your profile."));
      }
      applyProfile(await response.json());
    } catch (err) {
      setLoadError(err instanceof TypeError ? "Couldn't reach the profile service. Please try again." : err instanceof Error ? err.message : "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, [applyProfile]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function saveDetails(event: React.FormEvent) {
    event.preventDefault();
    setDetailsNotice(null);
    setSavingDetails(true);
    try {
      const response = await fetch(apiUrl("/api/profile"), {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, gender: gender || null }),
      });
      if (!response.ok) throw new Error(await readError(response, "Could not save your profile."));
      const data = await response.json();
      setProfile((previous) => (previous ? { ...previous, user: { ...previous.user, ...data.user } } : previous));
      setName(data.user.name ?? "");
      setDescription(data.user.description ?? "");
      setDetailsNotice({ kind: "success", text: "Profile updated." });
      await refetch();
    } catch (err) {
      setDetailsNotice({ kind: "error", text: err instanceof TypeError ? "Couldn't reach the profile service. Please try again." : err instanceof Error ? err.message : "Could not save your profile." });
    } finally {
      setSavingDetails(false);
    }
  }

  async function saveEmail(event: React.FormEvent) {
    event.preventDefault();
    setEmailNotice(null);
    setSavingEmail(true);
    try {
      const { error } = await authClient.changeEmail({ newEmail: emailInput, callbackURL: appUrl("/profile") });
      if (error) throw new Error(error.message || "Could not start the email change. Please try again.");
      setEmailNotice({ kind: "success", text: `We sent a verification link to ${emailInput}. Open it to finish adding your email.` });
      setEmailInput("");
      setShowEmailForm(false);
    } catch (err) {
      setEmailNotice({ kind: "error", text: err instanceof TypeError ? "Couldn't reach the account service. Please try again." : err instanceof Error ? err.message : "Could not start the email change." });
    } finally {
      setSavingEmail(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordNotice(null);
    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (error) throw new Error(error.message || "Could not change your password.");
      setPasswordNotice({ kind: "success", text: "Password updated. Other devices have been signed out." });
      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordForm(false);
    } catch (err) {
      setPasswordNotice({ kind: "error", text: err instanceof TypeError ? "Couldn't reach the account service. Please try again." : err instanceof Error ? err.message : "Could not change your password." });
    } finally {
      setSavingPassword(false);
    }
  }

  async function connectGoogle() {
    setLinkNotice(null);
    setLinking(true);
    try {
      const { error } = await authClient.linkSocial({ provider: "google", callbackURL: appUrl("/profile") });
      if (error) throw new Error(error.message || "Could not connect Google.");
    } catch (err) {
      setLinkNotice({ kind: "error", text: err instanceof Error ? err.message : "Could not connect Google." });
      setLinking(false);
    }
  }

  if (loading && !profile) {
    return (
      <main className="profile-page site-wrap" aria-busy="true">
        <p className="profile-loading">Loading your profile…</p>
      </main>
    );
  }

  if (loadError && !profile) {
    return (
      <main className="profile-page site-wrap">
        <div className="profile-card profile-error" role="alert">
          <h1>Profile unavailable</h1>
          <p>{loadError}</p>
          <Button type="button" onClick={() => void loadProfile()}>Try again</Button>
        </div>
      </main>
    );
  }

  if (!profile) return null;

  const { user, methods } = profile;
  const displayUsername = user.displayUsername || user.username;

  return (
    <main className="profile-page site-wrap">
      <Link to="/" className="profile-back"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link>

      <section className="profile-card profile-hero" aria-labelledby="profile-name">
        <UserAvatar user={{ name: user.name, username: displayUsername, image: user.profilePicture }} size={76} />
        <div className="profile-hero-copy">
          <p className="eyebrow">Your account</p>
          <h1 id="profile-name">{user.name}</h1>
          <p className="profile-meta">
            {displayUsername && <span>@{displayUsername}</span>}
            <span className={user.role === "ADMIN" ? "profile-role profile-role-admin" : "profile-role"}>
              {user.role === "ADMIN" ? "Administrator" : "Member"}
            </span>
          </p>
        </div>
      </section>

      <div className="profile-grid">
        <section className="profile-card" aria-labelledby="profile-details-heading">
          <h2 id="profile-details-heading">Profile details</h2>
          <form onSubmit={saveDetails} className="profile-form" aria-busy={savingDetails}>
            <NoticeText notice={detailsNotice} />
            <div className="profile-field">
              <Label htmlFor="profile-display-name">Display name</Label>
              <Input id="profile-display-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={60} required autoComplete="name" />
            </div>
            <div className="profile-field">
              <Label htmlFor="profile-description">About you</Label>
              <textarea
                id="profile-description"
                className="profile-textarea"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={4}
                placeholder="Tell other film fans what you love watching."
              />
              <small>{description.length}/500</small>
            </div>
            <div className="profile-field">
              <Label htmlFor="profile-gender">Gender</Label>
              <select id="profile-gender" value={gender} onChange={(event) => setGender(event.target.value)} className="profile-select">
                <option value="">Prefer not to say</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <Button type="submit" disabled={savingDetails}>{savingDetails ? "Saving…" : "Save changes"}</Button>
          </form>
        </section>

        <div className="profile-side">
          <section className="profile-card" aria-labelledby="profile-methods-heading">
            <h2 id="profile-methods-heading">Sign-in methods</h2>

            <div className="method-row">
              <div className="method-icon"><KeyRound size={18} aria-hidden="true" /></div>
              <div className="method-copy">
                <strong>Password</strong>
                <span>{methods.hasPassword ? "Use your username and password to sign in." : "No password set. You can sign in with Google."}</span>
              </div>
              <span className={methods.hasPassword ? "method-badge method-badge-on" : "method-badge"}>
                {methods.hasPassword && <Check size={13} aria-hidden="true" />}
                {methods.hasPassword ? "Set" : "Not set"}
              </span>
            </div>

            {methods.hasPassword && (
              <>
                <Button variant="outline" type="button" onClick={() => setShowPasswordForm((open) => !open)} aria-expanded={showPasswordForm}>
                  {showPasswordForm ? "Cancel" : "Change password"}
                </Button>
                {showPasswordForm && (
                  <form onSubmit={changePassword} className="profile-form profile-subform" aria-busy={savingPassword}>
                    <NoticeText notice={passwordNotice} />
                    <div className="profile-field">
                      <Label htmlFor="current-password">Current password</Label>
                      <Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
                    </div>
                    <div className="profile-field">
                      <Label htmlFor="new-password">New password</Label>
                      <Input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={6} required />
                    </div>
                    <Button type="submit" disabled={savingPassword}>{savingPassword ? "Updating…" : "Update password"}</Button>
                  </form>
                )}
                {!showPasswordForm && <NoticeText notice={passwordNotice} />}
              </>
            )}

            <hr className="profile-rule" />

            <div className="method-row">
              <div className="method-icon"><Link2 size={18} aria-hidden="true" /></div>
              <div className="method-copy">
                <strong>Google</strong>
                <span>{methods.googleConnected ? "You can sign in to this account with Google." : "Connect Google to sign in without typing your password."}</span>
              </div>
              <span className={methods.googleConnected ? "method-badge method-badge-on" : "method-badge"}>
                {methods.googleConnected && <Check size={13} aria-hidden="true" />}
                {methods.googleConnected ? "Connected" : "Not connected"}
              </span>
            </div>
            {!methods.googleConnected && (
              <Button variant="outline" type="button" onClick={() => void connectGoogle()} disabled={linking}>
                {linking ? "Opening Google…" : "Connect Google"}
              </Button>
            )}
            <NoticeText notice={linkNotice} />
          </section>

          <section className="profile-card" aria-labelledby="profile-email-heading">
            <h2 id="profile-email-heading">Email</h2>
            <div className="method-row">
              <div className="method-icon"><Mail size={18} aria-hidden="true" /></div>
              <div className="method-copy">
                <strong>{user.email ?? "No email added"}</strong>
                <span>
                  {user.email
                    ? user.emailVerified ? "Verified email address." : "Email added, not verified yet."
                    : "This account was created with a username. Add an email to use account recovery."}
                </span>
              </div>
            </div>
            <NoticeText notice={emailNotice} />
            {!showEmailForm ? (
              <Button variant="outline" type="button" onClick={() => setShowEmailForm(true)}>
                {user.email ? "Change email" : "Add email"}
              </Button>
            ) : (
              <form onSubmit={saveEmail} className="profile-form profile-subform" aria-busy={savingEmail}>
                <div className="profile-field">
                  <Label htmlFor="new-email">New email address</Label>
                  <Input id="new-email" type="email" autoComplete="email" value={emailInput} onChange={(event) => setEmailInput(event.target.value)} required />
                </div>
                <div className="profile-button-row">
                  <Button type="submit" disabled={savingEmail}>{savingEmail ? "Sending…" : "Send verification link"}</Button>
                  <Button variant="ghost" type="button" onClick={() => { setShowEmailForm(false); setEmailInput(""); }}>Cancel</Button>
                </div>
              </form>
            )}
          </section>

          <section className="profile-card" aria-labelledby="profile-session-heading">
            <h2 id="profile-session-heading">Session</h2>
            <p className="profile-muted"><ShieldCheck size={16} aria-hidden="true" /> Signed in securely with an HttpOnly session cookie.</p>
            <Button variant="outline" type="button" onClick={() => void signOut().then(() => { window.location.assign("/login"); })}>
              <LogOut size={16} aria-hidden="true" /> Sign out
            </Button>
          </section>
        </div>
      </div>
    </main>
  );
}
