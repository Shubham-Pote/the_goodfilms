import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiUrl, readError } from "@/lib/api";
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
  const { refetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [gender, setGender] = useState("");
  const [showDetailsForm, setShowDetailsForm] = useState(false);
  const [detailsNotice, setDetailsNotice] = useState<Notice>(null);
  const [savingDetails, setSavingDetails] = useState(false);

  const [googleNotice, setGoogleNotice] = useState<Notice>(null);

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

  useEffect(() => {
    const outcome = searchParams.get("google");
    if (!profile || !outcome) return;
    const error = searchParams.get("error");
    if (outcome === "linked" && profile.methods.googleConnected && !error) {
      setGoogleNotice({ kind: "success", text: "Google is connected. You can use either sign-in method." });
    } else {
      setGoogleNotice({ kind: "error", text: error?.toLowerCase() === "account_already_linked_to_different_user"
        ? "This Google account is already connected to another account. Choose a different Google account."
        : "Google could not be connected. Please try again." });
    }
    const next = new URLSearchParams(searchParams);
    next.delete("google");
    next.delete("error");
    setSearchParams(next, { replace: true });
  }, [profile, searchParams, setSearchParams]);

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

  const { user } = profile;
  const displayUsername = user.displayUsername || user.username;
  const joined = new Date(user.createdAt);
  const memberSince = Number.isNaN(joined.getTime()) ? null : joined.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <main className="profile-page site-wrap">
      <section className="profile-card profile-identity" aria-labelledby="profile-name">
      <div className="profile-hero">
        <UserAvatar user={{ name: user.name, username: displayUsername, image: user.profilePicture }} size={104} />
        <div className="profile-hero-copy">
          <h1 id="profile-name">{user.name}</h1>
          <p className="profile-meta">
            {displayUsername && <span>@{displayUsername}</span>}
            {user.role === "ADMIN" && <span className="profile-role profile-role-admin">Administrator</span>}
          </p>
        </div>
        <div className="profile-actions">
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
              <Button className="profile-edit" size="sm" type="button"><Pencil size={14} aria-hidden="true" /> Edit profile</Button>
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
      </div>
      <div className="profile-content">
        {!showDetailsForm && <NoticeText notice={detailsNotice} />}
        <NoticeText notice={googleNotice} />
        <div className="profile-about">
          <h2>About</h2>
          <p className={user.description ? "" : "profile-empty"}>{user.description || "Tell us a little about yourself and the films you love."}</p>
        </div>
        <dl className="profile-overview">
          {memberSince && <div><dt>Member since</dt><dd>{memberSince}</dd></div>}
          <div><dt>Gender</dt><dd>{user.gender || "Not specified"}</dd></div>
          {user.email && <div><dt>Email</dt><dd>{user.email}</dd></div>}
        </dl>
      </div>
      </section>
    </main>
  );
}
