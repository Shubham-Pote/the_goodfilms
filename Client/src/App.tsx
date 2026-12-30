import "./index.css";
import { Component, lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Login } from "./pages/Login";
import { SignUp } from "./pages/SignUp";
import { SearchPage } from "./pages/Search";
import { Header } from "./components/Header";
import { LivePage } from "./pages/LivePage";
import { AuthProvider, useAuth } from "./components/AuthProvider";
import { OpeningSequence } from "./components/OpeningSequence";
import { Button } from "./components/ui/button";

const queryClient = new QueryClient();
const Landing = lazy(() => import("./pages/Landing").then((module) => ({ default: module.Landing })));
const DetailsPage = lazy(() => import("./pages/DetailsPage").then((module) => ({ default: module.DetailsPage })));
const PlayerPage = lazy(() => import("./pages/PlayerPage").then((module) => ({ default: module.PlayerPage })));
const LivePlayerPage = lazy(() => import("./pages/LivePlayerPage").then((module) => ({ default: module.LivePlayerPage })));
const LiveAdminPage = lazy(() => import("./pages/LiveAdminPage").then((module) => ({ default: module.LiveAdminPage })));
const Profile = lazy(() => import("./pages/Profile").then((module) => ({ default: module.Profile })));

class RouteBoundary extends Component<{ children: React.ReactNode }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="session-gate" role="alert">
        <h1>This page could not load</h1>
        <Button onClick={() => window.location.reload()}>Reload page</Button>
      </main>
    );
  }
}

function SessionGate() {
  const { user, isPending, error, refetch } = useAuth();
  const location = useLocation();

  if (isPending) {
    // The opening sequence covers the screen while the session resolves.
    return <main className="session-gate" aria-busy="true" />;
  }

  if (error) {
    return (
      <main className="session-gate" role="alert">
        <h1>We couldn’t check your session</h1>
        <p>{error}</p>
        <Button type="button" onClick={() => void refetch()}>Try again</Button>
      </main>
    );
  }

  if (!user) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return <Outlet />;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, isPending } = useAuth();
  const location = useLocation();

  if (isPending) {
    // The opening sequence covers the screen while the session resolves.
    return <main className="session-gate" aria-busy="true" />;
  }

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from.startsWith("/") && !from.startsWith("//") ? from : "/"} replace />;
  }

  return <>{children}</>;
}

function AppLayout() {
  const location = useLocation();
  const { isPending, user } = useAuth();
  const [introComplete, setIntroComplete] = useState(false);
  // Hide header on player page (fullscreen experience)
  const isPlayerPage = location.pathname.startsWith("/play/");
  const isLivePlayerPage = location.pathname.startsWith("/live/") && location.pathname !== "/live";
  const isAuthPage = location.pathname === "/login" || location.pathname === "/signup";
  const isDetailPage = location.pathname.startsWith("/title/");

  // Keep the page still while the opening sequence is on screen.
  useEffect(() => {
    if (introComplete) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [introComplete]);

  return (
    <div className="app-shell">
      {!isPlayerPage && !isLivePlayerPage && !isAuthPage && !isDetailPage && <Header />}
      <RouteBoundary key={location.pathname}>
        <Suspense fallback={<main className="session-gate" role="status">Loading...</main>}>
          <Routes>
            <Route element={<SessionGate />}>
              <Route path="/" element={<Landing />} />
              <Route path="/title/:type/:id" element={<DetailsPage />} />
              <Route path="/play/:type/:id" element={<PlayerPage key={location.search} />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/live" element={<LivePage />} />
              <Route path="/live/:id" element={<LivePlayerPage />} />
              <Route path="/admin/live" element={user?.role === "ADMIN" ? <LiveAdminPage /> : <Navigate to="/live" replace />} />
            </Route>
            <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><SignUp /></PublicOnlyRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </RouteBoundary>
      {!introComplete && <OpeningSequence active={!isPending} onExited={() => setIntroComplete(true)} />}
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <AppLayout />
        </QueryClientProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
