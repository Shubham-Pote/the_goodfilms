import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "./Brand";

export function Footer() {
  function toTop() {
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    document.querySelector<HTMLElement>(".app-header .brand")?.focus({ preventScroll: true });
  }

  return (
    <footer className="film-footer" onClick={event => {
      if ((event.target as Element).closest('a[href^="/"]')) window.scrollTo(0, 0);
    }}>
      <div className="footer-main">
        <Brand />
        <nav aria-label="Footer navigation">
          <div>
            <h2>Explore</h2>
            <Link to="/">Home</Link>
            <Link to="/?tab=movies">Movies</Link>
            <Link to="/?tab=tv">TV Shows</Link>
            <Link to="/?tab=anime">Anime</Link>
          </div>
          <div>
            <h2>Quick links</h2>
            <Link to="/search">Search <kbd>/</kbd></Link>
            <Link to="/live">Live events</Link>
            <Link to="/profile">Profile</Link>
          </div>
        </nav>
        <button onClick={toTop} aria-label="Back to top"><span>Back to top</span><ArrowUp size={20} /></button>
      </div>
      <div className="footer-credits">
        <span>© {new Date().getFullYear()} The Good Films.</span>
        <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">Film data and artwork by TMDB <ArrowUpRight size={14} /></a>
      </div>
    </footer>
  );
}
