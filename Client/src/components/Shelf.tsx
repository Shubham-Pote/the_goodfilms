import { Children, memo, useEffect, useState, useRef } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Button } from "./ui/button";
import { CatalogPoster } from "./CatalogPoster";
import { PosterLink } from "./PosterLink";
import { hasPoster, useCollection } from "@/lib/tmdb";

export function Shelf({ title, loading, children, home, ranked }: { home?: boolean; ranked?: boolean; title: string; loading?: boolean; children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(1);
  const [edges, setEdges] = useState({ start: true, end: true });
  useEffect(() => {
    const track = row.current;
    if (!track) return;
    const update = () => {
      const start = track.scrollLeft <= 1;
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      if (home && !loading) {
        const visible = track.clientWidth / track.scrollWidth;
        track.parentElement?.style.setProperty("--range", (visible * 100) + "%");
        track.parentElement?.style.setProperty("--offset", (track.scrollLeft / track.scrollWidth * 100) + "%");
        if (ranked) {
          const step = track.children[1] && track.firstElementChild
            ? track.children[1].getBoundingClientRect().left - track.firstElementChild.getBoundingClientRect().left : 0;
          setFirst(step ? 1 + Math.round(track.scrollLeft / step) : 1);
        }
      }
      setEdges((previous) => previous.start === start && previous.end === end ? previous : { start, end });
    };
    const observer = new ResizeObserver(update);
    observer.observe(track);
    if (track.lastElementChild) observer.observe(track.lastElementChild);
    track.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); track.removeEventListener("scroll", update); };
  }, [children, home, ranked, loading]);

  function move(direction: number) {
    const track = row.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth * 0.82,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <section className="shelf" aria-label={title} aria-busy={loading || undefined}>
      <div className="shelf-heading">
        <h2>{title}</h2>
        {!loading && (!edges.start || !edges.end) && (
          <div className="shelf-controls">
            {home && ranked && <span className="range-count">{String(first).padStart(2, "0")} / {String(Children.count(children)).padStart(2, "0")}</span>}
            {home && <span className="range-track" aria-hidden="true" />}
            <Button variant="outline" size="icon" onClick={() => move(-1)} disabled={edges.start} aria-label={`Scroll ${title} left`}>{home ? <ArrowLeft /> : <ChevronLeft />}</Button>
            <Button variant="outline" size="icon" onClick={() => move(1)} disabled={edges.end} aria-label={`Scroll ${title} right`}>{home ? <ArrowRight /> : <ChevronRight />}</Button>
          </div>
        )}
      </div>
      <div ref={row} className="shelf-track">{children}</div>
    </section>
  );
}

const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const MovieRow = memo(function MovieRow({ title, endpoint, mediaType, home, movies, anime, ranked, showUnavailable }: { movies?: boolean; anime?: boolean; home?: boolean; ranked?: boolean; title: string; endpoint: string; mediaType: string; showUnavailable: boolean }) {
  const placeholder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(showUnavailable);
  useEffect(() => {
    if (visible || !placeholder.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisible(true);
    }, { rootMargin: "600px" });
    observer.observe(placeholder.current);
    return () => observer.disconnect();
  }, [visible]);

  const { data = [], isPending: isLoading, isError, refetch } = useCollection(endpoint, visible);
  const upcoming = endpoint === "/movie/upcoming";
  const today = new Date().toISOString().slice(0, 10);
  const items = ranked ? data.slice(0, 10) : data.filter(hasPoster);

  if (!isLoading && !items.length) {
    if (!showUnavailable && !(movies && isError)) return null;
    return (
      <section className="shelf" aria-label={title}>
        <div className="shelf-heading"><h2>{title}</h2></div>
        <div className="state-panel" role="status">
          {isError ? <>Could not load this collection. <Button variant="outline" onClick={() => void refetch()}>Try again</Button></>
            : "No titles are available in this collection right now."}
        </div>
      </section>
    );
  }

  return (
    <Shelf title={title} loading={isLoading} home={home || movies || ranked} ranked={ranked}>
      {isLoading
        ? Array.from({ length: 7 }, (_, index) => <div ref={index === 0 ? placeholder : undefined} className={ranked ? "ranked-film rank-loading" : "poster-skeleton"} key={index} />)
        : items.map((item, index) => ranked ? (
            <div className="ranked-film" key={`${item.media_type}-${item.id}`}>
              <span className="rank-number">
                <svg viewBox="0 0 80 160" aria-label={`Rank ${index + 1}`} role="img">
                  <text x="40" y="142" textAnchor="middle" textLength="74" lengthAdjust="spacingAndGlyphs">{index + 1}</text>
                </svg>
              </span>
              <CatalogPoster item={item} mediaType={mediaType} />
            </div>
          ) : movies ? (
            <CatalogPoster key={item.id} item={item} mediaType={mediaType} playable={!upcoming && (item.release_date || item.first_air_date || "") <= today}>
              <span className="movie-facts">
                {upcoming ? (
                  item.release_date && Number.isFinite(Date.parse(item.release_date))
                    ? dateLabel.format(new Date(item.release_date)) : "Date pending"
                ) : <>
                  <span>{[anime && (mediaType === "movie" ? "Film" : "Series"), (item.release_date || item.first_air_date)?.slice(0, 4)].filter(Boolean).join(" · ")}</span>
                  {!!item.vote_average && <span className="movie-score"><Star size={12} fill="currentColor" />{item.vote_average.toFixed(1)}</span>}
                </>}
              </span>
            </CatalogPoster>
          ) : home ? <CatalogPoster key={item.id} item={item} mediaType={mediaType} /> : <PosterLink key={`${item.media_type || mediaType}-${item.id}`} item={item} mediaType={mediaType} />)}
    </Shelf>
  );
});
