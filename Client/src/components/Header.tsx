import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Clapperboard, LogOut, Menu, Search, UserRound } from "lucide-react";
import { Brand } from "./Brand";
import { SearchOverlay } from "./SearchOverlay";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { useAuth } from "./AuthProvider";
import { UserAvatar } from "./UserAvatar";

const destinations = [
  { label: "Home", path: "/" },
  { label: "Movies", path: "/?tab=movies" },
  { label: "TV Shows", path: "/?tab=tv" },
  { label: "Anime", path: "/?tab=anime" },
  { label: "Live", path: "/live" },
];

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const profileMenu = useRef<HTMLDivElement>(null);
  const profileTrigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const logout = async () => {
    setMenuOpen(false);
    setProfileOpen(false);
    try {
      await signOut();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    const openSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey || menuOpen || searchOpen) return;
      if ((event.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", openSearch);
    return () => window.removeEventListener("keydown", openSearch);
  }, [menuOpen, searchOpen]);

  // Close the profile menu on outside click, Escape, and navigation.
  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!profileMenu.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileTrigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  const links = user?.role === "ADMIN"
    ? [...destinations, { label: "Live Admin", path: "/admin/live" }]
    : destinations;
  const tab = new URLSearchParams(location.search).get("tab");
  const currentPath = location.pathname === "/" && tab ? `/?tab=${tab}` : location.pathname;

  const navigation = links.map(({ label, path }) => (
    <Link key={path} to={path} aria-current={currentPath === path ? "page" : undefined} onClick={() => setMenuOpen(false)}>
      {label}
    </Link>
  ));

  const displayName = user?.name || user?.username || "Profile";

  return (
    <>
      <header className="app-header">
        <div className="site-wrap header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">{navigation}</nav>
          <div className="header-actions">
            <Button ref={searchButton} variant="outline" className="search-trigger" onClick={() => setSearchOpen(true)} aria-label="Search">
              <Search size={17} /><span>Search</span><kbd>/</kbd>
            </Button>
            {user ? (
              <div className="desktop-account profile-menu" ref={profileMenu}>
                <button
                  ref={profileTrigger}
                  type="button"
                  className="profile-trigger"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-controls="profile-menu"
                  onClick={() => setProfileOpen((open) => !open)}
                >
                  <UserAvatar user={user} size={32} />
                  <span className="account-name">{displayName}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                  <span className="sr-only">Open profile menu</span>
                </button>
                {profileOpen && (
                  <div id="profile-menu" className="profile-popover" role="menu" aria-label="Account">
                    <div className="profile-popover-head">
                      <strong>{displayName}</strong>
                      <span>{user.username ? `@${user.username}` : user.email}</span>
                    </div>
                    <Link role="menuitem" to="/profile" className="profile-menu-item">
                      <UserRound size={16} aria-hidden="true" /> Profile
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link role="menuitem" to="/admin/live" className="profile-menu-item">
                        <Clapperboard size={16} aria-hidden="true" /> Live Admin
                      </Link>
                    )}
                    <button role="menuitem" type="button" className="profile-menu-item" onClick={() => void logout()}>
                      <LogOut size={16} aria-hidden="true" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button variant="ghost" className="desktop-account" asChild><Link to="/login">Sign in</Link></Button>
            )}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="menu-trigger" aria-label="Open navigation"><Menu size={22} /></Button>
              </SheetTrigger>
              <SheetContent className="mobile-sheet" aria-describedby={undefined}>
                <SheetTitle>Explore</SheetTitle>
                <nav aria-label="Main navigation">{navigation}</nav>
                <div className="mobile-account">
                  {user ? (
                    <>
                      <div className="mobile-account-id">
                        <UserAvatar user={user} size={38} />
                        <span>
                          <strong>{displayName}</strong>
                          {user.username && <small>@{user.username}</small>}
                        </span>
                      </div>
                      <div className="mobile-account-actions">
                        <Button variant="outline" asChild>
                          <Link to="/profile" onClick={() => setMenuOpen(false)}><UserRound size={16} /> Profile</Link>
                        </Button>
                        <Button variant="outline" onClick={() => void logout()}><LogOut size={16} />Sign out</Button>
                      </div>
                    </>
                  ) : <Button asChild><Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link></Button>}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} returnFocus={searchButton} />
    </>
  );
}
