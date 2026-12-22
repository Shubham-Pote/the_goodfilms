import "./index.css";
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { SignUp } from "./pages/SignUp";
import { DetailsPage } from "./pages/DetailsPage";
import { PlayerPage } from "./pages/PlayerPage";
import { SearchPage } from "./pages/Search";
import { Header } from "./components/Header";
import { LivePage } from "./pages/LivePage";
import { LivePlayerPage } from "./pages/LivePlayerPage";
import { LiveAdminPage } from "./pages/LiveAdminPage";
import { Profile } from "./pages/Profile";
import { AuthProvider, useAuth } from "./components/AuthProvider";
import { OpeningSequence } from "./components/OpeningSequence";
import { Button } from "./components/ui/button";

function SessionGate({ children }: { children: React.ReactNode }) {
  const { user, isPending, error, refetch } = useAuth();
  const location = useLocation();

  if (isPending) {
    // The opening sequence covers the screen while the session resolves.
    return <main className="session-gate" aria-busy="true" />;
  }

  if (!user) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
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

  return <>{children}</>;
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
  const { isPending } = useAuth();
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
      <Routes>
        <Route path="/title/:type/:id" element={<SessionGate><DetailsPage /></SessionGate>} />
        <Route path="/play/:type/:id" element={<SessionGate><PlayerPage /></SessionGate>} />
        <Route path="/search" element={<SessionGate><SearchPage /></SessionGate>} />
        <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
        <Route path="/signup" element={<PublicOnlyRoute><SignUp /></PublicOnlyRoute>} />
        <Route path="/profile" element={<SessionGate><Profile /></SessionGate>} />
        <Route path="/live" element={<SessionGate><LivePage /></SessionGate>} />
        <Route path="/live/:id" element={<SessionGate><LivePlayerPage /></SessionGate>} />
        <Route path="/admin/live" element={<SessionGate><LiveAdminPage /></SessionGate>} />
        <Route path="/" element={<SessionGate><Landing /></SessionGate>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!introComplete && <OpeningSequence active={!isPending} onExited={() => setIntroComplete(true)} />}
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
