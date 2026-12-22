type AvatarUser = {
  name?: string | null;
  username?: string | null;
  image?: string | null;
};

export function initialsFor(user: AvatarUser | null): string {
  const source = (user?.name || user?.username || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function UserAvatar({ user, size = 32 }: { user: AvatarUser | null; size?: number }) {
  const dimension = { width: size, height: size };
  if (user?.image) {
    return <img className="user-avatar" style={dimension} src={user.image} alt="" referrerPolicy="no-referrer" />;
  }
  return (
    <span className="user-avatar" style={{ ...dimension, fontSize: Math.max(11, Math.round(size * 0.38)) }} aria-hidden="true">
      {initialsFor(user)}
    </span>
  );
}
