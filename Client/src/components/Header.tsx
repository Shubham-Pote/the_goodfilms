import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Menu, Search, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Brand } from "./Brand";
import { SearchOverlay } from "./SearchOverlay";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { useAuth } from "./AuthProvider";
import { UserAvatar } from "./UserAvatar";
import { authClient } from "@/lib/auth-client";
import { appUrl } from "@/lib/api";
import { GoogleMark } from "../pages/Login";

const destinations = [
  { label: "Home", path: "/" },
  { label: "Movies", path: "/?tab=movies" },
  { label: "TV Shows", path: "/?tab=tv" },
  { label: "Anime", path: "/?tab=anime" },
  { label: "Live", path: "/live" },
];

export function Header() {
  const [split, setSplit] = useState(() => window.scrollY > 48);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [accountError, setAccountError] = useState("");
  const searchButton = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  useEffect(() => {
    const update = () => setSplit(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const logout = async () => {
    setMenuOpen(false);
    try {
      await signOut();
      setAccountOpen(false);
      navigate("/login", { replace: true });
    } catch {
      setAccountError("Could not sign out. Please try again.");
      setAccountOpen(true);
    }
  };

  const { data: googleConnected = null, isError: accountLookupFailed } = useQuery({
    queryKey: ["google-connected", user?.id],
    enabled: accountOpen && !!user,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await authClient.listAccounts();
      if (error || !data) throw new Error("Could not check your Google connection.");
      return data.some((account) => account.providerId === "google");
    },
  });

  async function connectGoogle() {
    setAccountError("");
    setConnectingGoogle(true);
    try {
      const { error, data } = await authClient.linkSocial({
        provider: "google",
        callbackURL: appUrl("/profile?google=linked"),
        errorCallbackURL: appUrl("/profile?google=error"),
      });
      if (error) throw new Error(error.message || "Could not connect Google.");
      if (!data?.redirect) window.location.assign(appUrl("/profile?google=linked"));
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : "Could not connect Google.");
      setConnectingGoogle(false);
    }
  }

  useEffect(() => {
    const openSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey || menuOpen || searchOpen || accountOpen) return;
      if ((event.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", openSearch);
    return () => window.removeEventListener("keydown", openSearch);
  }, [menuOpen, searchOpen, accountOpen]);

  const links = user?.role === "ADMIN"
    ? [...destinations, { label: "Live Admin", path: "/admin/live" }]
    : destinations;
  const params = new URLSearchParams(location.search);
  const tab = params.get("tab") || (params.has("genre") ? "movies" : "");
  const currentPath = location.pathname === "/" && tab ? `/?tab=${tab}` : location.pathname;

  const navigation = links.map(({ label, path }) => (
    <Link key={path} to={path} aria-current={currentPath === path ? "page" : undefined} onClick={() => setMenuOpen(false)}>
      {label}
    </Link>
  ));

  const displayName = user?.name || user?.username || "Profile";

  return (
    <>
      <header className="app-header" data-split={split}>
        <div className="site-wrap header-inner">
          <div className="header-brand"><Brand /></div>
          <div className="header-cluster">
            <nav className="desktop-nav" aria-label="Main navigation">{navigation}</nav>
            <div className="header-actions">
              <Button ref={searchButton} variant="outline" className="search-trigger" onClick={() => setSearchOpen(true)} aria-label="Search">
                <Search size={17} /><span>Search</span><kbd>/</kbd>
              </Button>
              {user ? (
                <DropdownMenu.Root open={accountOpen} onOpenChange={(open) => { setAccountError(""); setAccountOpen(open); }}>
                  <DropdownMenu.Trigger className="profile-trigger" aria-label={`Account menu for ${displayName}`}>
                    <UserAvatar user={user} size={32} />
                    <span className="account-name">{displayName}</span>
                    <ChevronDown className="account-chevron" size={14} aria-hidden="true" />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content className="account-dropdown" align="end" sideOffset={10} collisionPadding={12}>
                      <DropdownMenu.Item className="account-dropdown-item" asChild>
                        <Link to="/profile"><UserRound size={17} /> Profile</Link>
                      </DropdownMenu.Item>
                      {googleConnected !== true && (
                        <DropdownMenu.Item className="account-dropdown-item" disabled={googleConnected === null || connectingGoogle} onSelect={(event) => { event.preventDefault(); void connectGoogle(); }}>
                          <GoogleMark /> {connectingGoogle ? "Opening Google…" : "Connect Google"}
                        </DropdownMenu.Item>
                      )}
                      <DropdownMenu.Separator className="account-dropdown-separator" />
                      <DropdownMenu.Item className="account-dropdown-item account-logout" onSelect={() => void logout()}>
                        <LogOut size={17} /> Sign out
                      </DropdownMenu.Item>
                      {(accountError || accountLookupFailed) && <p className="account-dropdown-error" role="alert">{accountError || "Could not check your Google connection."}</p>}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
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
                  {!user && <div className="mobile-account"><Button asChild><Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link></Button></div>}
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} returnFocus={searchButton} />
    </>
  );
}
