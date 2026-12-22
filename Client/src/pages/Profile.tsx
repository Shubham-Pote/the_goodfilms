import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, LogOut, Mail, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiUrl, appUrl, readError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthProvider";
import { UserAvatar } from "@/components/UserAvatar";
import { GoogleMark } from "./Login";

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
  const [showDetailsForm, setShowDetailsForm] = useState(false);
  const [detailsNotice, setDetailsNotice] = useState<Notice>(null);
  const [savingDetails, setSavingDetails] = useState(false);

  const [emailInput, setEmailInput] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailNotice, setEmailNotice] = useState<Notice>(null);
  const [savingEmail, setSavingEmail] = useState(false);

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
      setShowDetailsForm(false);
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
  const googleSignIn = methods.googleConnected && (!methods.hasPassword || authClient.getLastUsedLoginMethod() === "google");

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
            {googleSignIn && <span className="profile-google" role="img" aria-label="Signed in with Google"><GoogleMark /></span>}
            {user.role === "ADMIN" && <span className="profile-role profile-role-admin">Administrator</span>}
          </p>
        </div>
        <Button className="profile-signout" size="sm" variant="outline" type="button" onClick={() => void signOut().then(() => { window.location.assign("/login"); })}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </Button>
      </section>

      <section className="profile-card" aria-labelledby="profile-details-heading">
        <div className="profile-card-heading">
          <h2 id="profile-details-heading">Profile details</h2>
          <Dialog open={showDetailsForm} onOpenChange={(open) => {
            setShowDetailsForm(open);
            if (open) {
              setName(user.name);
              setDescription(user.description ?? "");
              setGender(user.gender ?? "");
              setDetailsNotice(null);
            }
          }}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" type="button"><Pencil size={14} aria-hidden="true" /> Edit profile</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Edit profile</DialogTitle>
              <DialogDescription>Update your personal details.</DialogDescription>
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
            </DialogContent>
          </Dialog>
        </div>
        {!showDetailsForm && <NoticeText notice={detailsNotice} />}
        <dl className="profile-overview">
          <div>
            <dt>About</dt>
            <dd>{user.description || "Add a little about yourself."}</dd>
          </div>
          <div>
            <dt>Gender</dt>
            <dd>{user.gender || "Not specified"}</dd>
          </div>
          {user.email && <div><dt>Email</dt><dd>{user.email}</dd></div>}
        </dl>
        {methods.hasPassword && !googleSignIn && !user.email && (
          <div className="profile-email-action">
            {!showEmailForm && <NoticeText notice={emailNotice} />}
            <Dialog open={showEmailForm} onOpenChange={(open) => {
              setShowEmailForm(open);
              if (open) setEmailNotice(null);
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" type="button"><Mail size={16} aria-hidden="true" /> Add email</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-sm">
                <DialogTitle>Add email</DialogTitle>
                <DialogDescription>Add a recovery email to your account.</DialogDescription>
                <form onSubmit={saveEmail} className="profile-form" aria-busy={savingEmail}>
                  <NoticeText notice={emailNotice} />
                  <div className="profile-field">
                    <Label htmlFor="new-email">Email address</Label>
                    <Input id="new-email" type="email" autoComplete="email" value={emailInput} onChange={(event) => setEmailInput(event.target.value)} required />
                  </div>
                  <Button type="submit" disabled={savingEmail}>{savingEmail ? "Sending…" : "Send verification link"}</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </section>
    </main>
  );
}
